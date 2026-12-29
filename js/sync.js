// Gemeinsames Bearbeiten über Supabase.
// Sparsam: Es werden nur geänderte Einzelteile (Zeichen, Einträge, Geschosse) übertragen,
// live per Broadcast an die anderen Geräte und dauerhaft in einer einzigen Tabelle.
import { logWeather } from './afspdf.js';
import { SB_DEFAULT } from './config.js';
import { S, saveEinsatz, unsaved, emit, prefs, blankFloor, hooks, logNeu } from './state.js';
import { H, fieldMarks, merge, mergeable } from './merge.js';
import { uid, toast, $ } from './util.js';
import * as E2E from './e2e.js';

export const SQL = `-- Lagekarte: einmalig im Supabase SQL Editor ausführen
-- Geräte melden sich anonym an; Zugriff nur für freigegebene Geräte einer Einheit.
create table if not exists public.lk_units (
  id text primary key, name text not null,
  fixed_key text not null, guest_key text not null,
  created timestamptz not null default now());
create table if not exists public.lk_members (
  unit text not null references public.lk_units(id) on delete cascade,
  uid uuid not null, name text not null default '',
  role text not null default 'guest' check (role in ('fixed', 'guest')),
  status text not null default 'pending' check (status in ('pending', 'ok', 'blocked')),
  updated timestamptz not null default now(),
  primary key (unit, uid));
create table if not exists public.lk_items (
  unit text not null references public.lk_units(id) on delete cascade,
  room text not null, id text not null, kind text not null, data jsonb,
  u bigint not null, deleted boolean not null default false,
  primary key (unit, room, id));
create index if not exists lk_items_unit on public.lk_items(unit);

-- Benutzerkonten (v97): Personen- und Gerätekonten mit Rolle 'admin' oder 'lead' (Führungskraft).
-- lk_members.role: 'admin'/'lead' = mit Konto angemeldet, 'fixed' = alter Stammgerät-Link (nur Übergang), 'guest' = Gast-Link.
-- In lk_accounts liegen nur: Prüfwert des Passworts (PBKDF2 auf dem Gerät, hier nochmals SHA-256), der auf dem Gerät mit dem
-- Passwort verschlüsselte Einheitsschlüssel und bei Gerätekonten die mit dem Einheitsschlüssel verschlüsselten Einstellungen.
alter table public.lk_members add column if not exists acc text;
alter table public.lk_members drop constraint if exists lk_members_role_check;
alter table public.lk_members add constraint lk_members_role_check check (role in ('fixed', 'guest', 'admin', 'lead'));
alter table public.lk_units add column if not exists links_off boolean not null default false;
create table if not exists public.lk_accounts (
  login text primary key, unit text not null references public.lk_units(id) on delete cascade,
  name text not null, proof text not null, blob jsonb not null,
  fails int not null default 0, locked_until timestamptz,
  created timestamptz not null default now(), last_login timestamptz);
alter table public.lk_accounts add column if not exists role text not null default 'lead';
alter table public.lk_accounts add column if not exists kind text not null default 'device';
alter table public.lk_accounts add column if not exists disabled boolean not null default false;
alter table public.lk_accounts add column if not exists prefs jsonb;
-- v98: Startpasswort vom Admin – beim ersten Anmelden muss ein eigenes Passwort festgelegt werden
alter table public.lk_accounts add column if not exists must_change boolean not null default false;
alter table public.lk_accounts drop constraint if exists lk_accounts_role_check;
alter table public.lk_accounts add constraint lk_accounts_role_check check (role in ('admin', 'lead'));
alter table public.lk_accounts drop constraint if exists lk_accounts_kind_check;
alter table public.lk_accounts add constraint lk_accounts_kind_check check (kind in ('person', 'device'));
alter table public.lk_accounts enable row level security;
revoke all on public.lk_accounts from anon, authenticated;
-- Geräte, die mit einem Zugangskonto aus v96 angemeldet sind, bekommen die Rolle ihres Kontos
update public.lk_members m set role = a.role from public.lk_accounts a where m.acc = a.login and m.role = 'fixed';
alter table public.lk_units enable row level security;
alter table public.lk_members enable row level security;
alter table public.lk_items enable row level security;

-- Wirksame Rolle dieses Geräts in der Einheit (null = kein Zugriff): freigegeben, Konto nicht gesperrt,
-- alte Stammgerät-Links nur, solange der Admin sie nicht abgeschaltet hat
create or replace function public.lk_role(p_unit text) returns text
language sql stable security definer set search_path = public as $$
  select m.role from lk_members m join lk_units u on u.id = m.unit
  where m.unit = p_unit and m.uid = auth.uid() and m.status = 'ok'
    and not (m.role = 'fixed' and u.links_off)
    and (m.acc is null or exists (select 1 from lk_accounts a where a.login = m.acc and not a.disabled and not a.must_change)) $$;
create or replace function public.lk_ok(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_role(p_unit) is not null $$;
-- Mitglied der Einheit (kein Gast): Admin, Führungskraft oder altes Stammgerät
create or replace function public.lk_fixed(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.lk_role(p_unit) in ('admin', 'lead', 'fixed'), false) $$;
-- Admin: Konten, Rollen, FE2, Links. Alte Stammgeräte behalten diese Rechte bis zum Abschalten der Links (Einrichtung des ersten Admins).
create or replace function public.lk_admin(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.lk_role(p_unit) in ('admin', 'fixed'), false) $$;
create or replace function public.lk_key() returns text language sql volatile as $$
  select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') $$;

drop policy if exists "lk items" on public.lk_items;
create policy "lk items" on public.lk_items for all to authenticated
  using (public.lk_ok(unit)) with check (public.lk_ok(unit));
drop policy if exists "lk members" on public.lk_members;
create policy "lk members" on public.lk_members for select to authenticated
  using (uid = auth.uid() or public.lk_ok(unit));

create or replace function public.lk_create_unit(p_name text, p_dev text) returns json
language plpgsql security definer set search_path = public as $$
declare v_id text := substr(lk_key(), 1, 12); v_f text := lk_key(); v_g text := lk_key();
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  -- Nur die erste Einheit darf jeder anlegen, weitere nur ein Stammgerät (verhindert Missbrauch des Projekts)
  if exists (select 1 from lk_units) and not exists (select 1 from lk_members where uid = auth.uid() and role in ('fixed', 'admin') and status = 'ok')
    then raise exception 'Neue Einheiten kann nur ein Admin anlegen'; end if;
  insert into lk_units (id, name, fixed_key, guest_key) values (v_id, p_name, v_f, v_g);
  insert into lk_members (unit, uid, name, role, status) values (v_id, auth.uid(), p_dev, 'fixed', 'ok');
  return json_build_object('id', v_id, 'name', p_name, 'fixed_key', v_f, 'guest_key', v_g);
end $$;

create or replace function public.lk_join(p_unit text, p_key text, p_dev text) returns json
language plpgsql security definer set search_path = public as $$
declare un lk_units; m lk_members; v_role text;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select * into un from lk_units where id = p_unit;
  if not found then raise exception 'Einheit unbekannt'; end if;
  select * into m from lk_members where unit = p_unit and uid = auth.uid();
  if p_key = un.fixed_key then
    if un.links_off then raise exception 'Stammgerät-Links sind abgeschaltet – bitte mit Benutzerkonto anmelden'; end if;
    v_role := 'fixed';
  elsif p_key = un.guest_key then
    -- Gast-Links gelten nur, solange ein Einsatz läuft (und werden beim Einsatzende erneuert)
    if not exists (select 1 from lk_items where unit = p_unit and room = p_unit || ':unit' and id = 'active' and not deleted)
      then raise exception 'Gast-Link ungültig: kein laufender Einsatz'; end if;
    v_role := 'guest';
  elsif found and m.status = 'ok' then   -- schon freigegeben (auch per Konto): erneuerte Links trennen das Gerät nicht
    if m.role = 'fixed' and un.links_off then raise exception 'Stammgerät-Links sind abgeschaltet – bitte mit Benutzerkonto anmelden'; end if;
    if m.acc is not null and exists (select 1 from lk_accounts where login = m.acc and disabled) then raise exception 'Konto gesperrt – bitte an einen Admin wenden'; end if;
    if m.acc is not null and exists (select 1 from lk_accounts where login = m.acc and must_change) then raise exception 'Bitte neu anmelden und ein eigenes Passwort festlegen'; end if;
    v_role := m.role;
  else raise exception 'Link ungültig oder erneuert'; end if;
  if not found then
    insert into lk_members (unit, uid, name, role, status)
    values (p_unit, auth.uid(), p_dev, v_role, case when v_role = 'fixed' then 'ok' else 'pending' end);
  elsif m.status <> 'blocked' then
    update lk_members set name = p_dev, updated = now(),
      role = case when v_role = 'fixed' and role = 'guest' then 'fixed' else role end,
      status = case when v_role = 'fixed' then 'ok' else status end
    where unit = p_unit and uid = auth.uid();
  end if;
  select * into m from lk_members where unit = p_unit and uid = auth.uid();
  return json_build_object('name', un.name, 'role', m.role, 'status', m.status);
end $$;

create or replace function public.lk_set_member(p_unit text, p_uid uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Führungskräfte dürfen freigeben'; end if;
  if p_status not in ('ok', 'pending', 'blocked') then raise exception 'Status ungültig'; end if;
  if p_uid = auth.uid() then raise exception 'Eigenes Gerät nicht änderbar'; end if;
  if not lk_admin(p_unit) and exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role <> 'guest')
    then raise exception 'Geräte der Einheit kann nur ein Admin sperren'; end if;
  -- Admin-Geräte nie über die Geräteliste sperren (nur über Benutzerkonten), damit der Admin nicht verloren geht
  if p_status <> 'ok' and exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role = 'admin')
    then raise exception 'Admin-Geräte können hier nicht gesperrt werden (unter Benutzerkonten verwalten)'; end if;
  update lk_members set status = p_status, updated = now() where unit = p_unit and uid = p_uid;
end $$;

create or replace function public.lk_end_guests(p_unit text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Stammgeräte'; end if;
  -- Gäste gehören nur zu einem Einsatz: komplett aus der Einheit entfernen und Gast-Link erneuern
  delete from lk_members where unit = p_unit and role = 'guest';
  update lk_units set guest_key = lk_key() where id = p_unit;
  -- Feuerwehrpläne, die für diesen Einsatz an Gäste freigegeben waren, wieder sperren
  delete from lk_plan_share where unit = p_unit;
end $$;

create or replace function public.lk_remove_member(p_unit text, p_uid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Stammgeräte'; end if;
  if p_uid = auth.uid() then raise exception 'Eigenes Gerät: bitte „Abmelden“'; end if;
  if not lk_admin(p_unit) and exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role <> 'guest')
    then raise exception 'Geräte der Einheit kann nur ein Admin entfernen'; end if;
  -- Admin-Geräte nur, wenn sie mit dem eigenen Konto angemeldet sind (alte Anmeldungen aufräumen)
  if exists (select 1 from lk_members where unit = p_unit and uid = p_uid and role = 'admin'
      and acc is distinct from (select acc from lk_members where unit = p_unit and uid = auth.uid()))
    then raise exception 'Admin-Geräte können hier nicht entfernt werden (unter Benutzerkonten verwalten)'; end if;
  delete from lk_members where unit = p_unit and uid = p_uid;
end $$;

-- Eigenes Gerät abmelden (Einheit verlassen)
create or replace function public.lk_leave(p_unit text) returns void
language sql security definer set search_path = public as $$
  delete from lk_members where unit = p_unit and uid = auth.uid() and status <> 'blocked' $$;

create or replace function public.lk_keys(p_unit text, p_renew boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare un lk_units;
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if p_renew and not lk_admin(p_unit) then raise exception 'Links erneuern darf nur ein Admin'; end if;
  if p_renew then update lk_units set fixed_key = lk_key(), guest_key = lk_key() where id = p_unit; end if;
  select * into un from lk_units where id = p_unit;
  -- Stammgerät-Link nur für Admins und nur, solange die alten Links nicht abgeschaltet sind
  return json_build_object('fixed_key', case when lk_admin(p_unit) and not un.links_off then un.fixed_key end, 'guest_key', un.guest_key);
end $$;

revoke all on public.lk_units, public.lk_members, public.lk_items from anon;
grant select, insert, update, delete on public.lk_items to authenticated;
grant select on public.lk_members to authenticated;
revoke execute on function public.lk_create_unit(text, text), public.lk_join(text, text, text),
  public.lk_set_member(text, uuid, text), public.lk_end_guests(text), public.lk_keys(text, boolean),
  public.lk_remove_member(text, uuid), public.lk_leave(text) from public, anon;
grant execute on function public.lk_create_unit(text, text), public.lk_join(text, text, text),
  public.lk_set_member(text, uuid, text), public.lk_end_guests(text), public.lk_keys(text, boolean),
  public.lk_remove_member(text, uuid), public.lk_leave(text) to authenticated;

-- FE2-Alarmierung (Alamos): FE2 ruft die Funktion „fe2-alarm“ auf, die den Alarm sofort mit dem
-- öffentlichen Schlüssel der Einheit verschlüsselt. Hier liegen nur: Prüfsumme des Zugangsschlüssels,
-- öffentlicher Schlüssel und die (mit dem Einheitsschlüssel verschlüsselten) Einstellungen der Stammgeräte.
create table if not exists public.lk_fe2 (
  unit text primary key references public.lk_units(id) on delete cascade,
  hash text not null unique, pub jsonb not null, cfg jsonb,
  updated timestamptz not null default now());
alter table public.lk_fe2 enable row level security;
revoke all on public.lk_fe2 from anon, authenticated;

create or replace function public.lk_fe2_setup(p_unit text, p_hash text, p_pub jsonb, p_cfg jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if p_hash is null then
    delete from lk_fe2 where unit = p_unit;
    delete from lk_items where unit = p_unit and room = p_unit || ':fe2';
    return; end if;
  if length(p_hash) <> 64 or p_pub is null then raise exception 'Schlüssel ungültig'; end if;
  insert into lk_fe2 (unit, hash, pub, cfg) values (p_unit, p_hash, p_pub, p_cfg)
    on conflict (unit) do update set hash = excluded.hash, pub = excluded.pub, cfg = excluded.cfg, updated = now();
end $$;

-- Einstellungen nur für Stammgeräte (Gäste bekommen den privaten Schlüssel nie)
create or replace function public.lk_fe2_get(p_unit text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Stammgeräte'; end if;
  return (select cfg from lk_fe2 where unit = p_unit);
end $$;

-- Für die Funktion „fe2-alarm“: nur mit gültigem Zugangsschlüssel (als Prüfsumme)
create or replace function public.lk_fe2_pub(p_hash text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('unit', unit, 'pub', pub) from lk_fe2 where hash = p_hash $$;

-- p_kind: 'fe2' = Alarm, 'fe2u' = Statusmeldung / nachgebuchtes Fahrzeug (häufig, kurzlebig)
drop function if exists public.lk_fe2_push(text, jsonb);
create or replace function public.lk_fe2_push(p_hash text, p_data jsonb, p_kind text default 'fe2') returns void
language plpgsql security definer set search_path = public as $$
declare v_unit text; v_now bigint := (extract(epoch from now()) * 1000)::bigint; v_kind text := case when p_kind = 'fe2u' then 'fe2u' else 'fe2' end;
  v_max int := case when p_kind = 'fe2u' then 300 else 50 end;
begin
  select unit into v_unit from lk_fe2 where hash = p_hash;
  if v_unit is null then raise exception 'Schlüssel ungültig'; end if;
  if coalesce(p_data->>'e2e', '') <> '2' or octet_length(p_data::text) > 40000 then raise exception 'Daten ungültig'; end if;
  -- nicht abgeholte Alarme nach 24 Stunden, Statusmeldungen nach 30 Minuten löschen; Obergrenzen gegen Missbrauch
  delete from lk_items where unit = v_unit and room = v_unit || ':fe2'
    and ((kind = 'fe2' and u < v_now - 86400000) or (kind = 'fe2u' and u < v_now - 1800000));
  if (select count(*) from lk_items where unit = v_unit and room = v_unit || ':fe2' and kind = v_kind) >= v_max
    then raise exception 'Zu viele offene Meldungen'; end if;
  insert into lk_items (unit, room, id, kind, data, u)
  values (v_unit, v_unit || ':fe2', replace(gen_random_uuid()::text, '-', ''), v_kind, p_data, v_now);
  -- Tablets sofort wecken (Hinweis ohne Inhalt; s = Statusmeldung, nur für Tablets im Einsatz)
  begin perform realtime.send(jsonb_build_object('type', 'fe2', 's', v_kind = 'fe2u'), 'unit', 'lk:' || v_unit || ':u', true);
  exception when others then null; end;
end $$;
revoke execute on function public.lk_fe2_setup(text, text, jsonb, jsonb), public.lk_fe2_get(text),
  public.lk_fe2_pub(text), public.lk_fe2_push(text, jsonb, text) from public, anon;
grant execute on function public.lk_fe2_setup(text, text, jsonb, jsonb), public.lk_fe2_get(text) to authenticated;
grant execute on function public.lk_fe2_pub(text), public.lk_fe2_push(text, jsonb, text) to anon, authenticated, service_role;

-- Live-Kanäle (Kanalname lk:<Einheit>:<…>) nur für freigegebene Geräte
drop policy if exists "lk rt read" on realtime.messages;
create policy "lk rt read" on realtime.messages for select to authenticated
  using (realtime.messages.extension in ('broadcast', 'presence') and public.lk_ok(split_part(realtime.topic(), ':', 2)));
drop policy if exists "lk rt write" on realtime.messages;
create policy "lk rt write" on realtime.messages for insert to authenticated
  with check (realtime.messages.extension in ('broadcast', 'presence') and public.lk_ok(split_part(realtime.topic(), ':', 2)));

-- Rückmeldungen (Fehler / Verbesserungsvorschläge) aus der App: Inhalt Ende-zu-Ende-verschlüsselt.
-- Melden darf jedes freigegebene Gerät der Einheit. Lesen und bearbeiten nur die Empfänger-Geräte
-- (lk_fb_readers): das erste Stammgerät, das „Rückmeldungen hier empfangen“ wählt, weitere nur auf dessen Freigabe.
create table if not exists public.lk_feedback (
  id uuid primary key default gen_random_uuid(),
  unit text not null references public.lk_units(id) on delete cascade,
  uid uuid not null, status text not null default 'open' check (status in ('open', 'done')),
  data jsonb not null, created timestamptz not null default now());
create index if not exists lk_feedback_unit on public.lk_feedback(unit, created desc);
alter table public.lk_feedback enable row level security;
revoke all on public.lk_feedback from anon, authenticated;

create table if not exists public.lk_fb_readers (
  unit text not null references public.lk_units(id) on delete cascade,
  uid uuid not null, name text not null default '', primary key (unit, uid));
alter table public.lk_fb_readers add column if not exists acc text;   -- v97: Empfänger bleibt es auch nach Neuinstallation (gleiches Konto)
alter table public.lk_fb_readers enable row level security;
revoke all on public.lk_fb_readers from anon, authenticated;
create or replace function public.lk_fb_reader(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select lk_fixed(p_unit) and exists (select 1 from lk_fb_readers r where r.unit = p_unit and (r.uid = auth.uid()
    or (r.acc is not null and r.acc = (select m.acc from lk_members m where m.unit = p_unit and m.uid = auth.uid())))) $$;

-- Stand für dieses Gerät: Empfänger? Gibt es schon einen? (nur Stammgeräte)
create or replace function public.lk_fb_status(p_unit text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then return json_build_object('reader', false, 'any', true); end if;
  return json_build_object('reader', lk_fb_reader(p_unit), 'any', exists (select 1 from lk_fb_readers where unit = p_unit),
    'open', case when lk_fb_reader(p_unit) then (select count(*) from lk_feedback where unit = p_unit and status = 'open') else 0 end);
end $$;
-- Empfänger festlegen: das eigene Gerät, solange es noch keinen gibt; sonst gibt ein Empfänger weitere Stammgeräte frei
create or replace function public.lk_fb_grant(p_unit text, p_uid uuid, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text; v_acc text;
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if exists (select 1 from lk_fb_readers where unit = p_unit) and not lk_fb_reader(p_unit)
    then raise exception 'Rückmeldungen empfängt bereits ein anderes Gerät'; end if;
  if not exists (select 1 from lk_fb_readers where unit = p_unit) and p_uid <> auth.uid()
    then raise exception 'Zuerst das eigene Gerät als Empfänger festlegen'; end if;
  if not p_on then
    if p_uid = auth.uid() and (select count(*) from lk_fb_readers where unit = p_unit) = 1
      then raise exception 'Mindestens ein Empfänger-Gerät muss bleiben'; end if;
    delete from lk_fb_readers where unit = p_unit and uid = p_uid; return; end if;
  select name, acc into v_name, v_acc from lk_members where unit = p_unit and uid = p_uid and role in ('fixed', 'admin', 'lead') and status = 'ok';
  if not found then raise exception 'Nur freigegebene Geräte der Einheit'; end if;
  insert into lk_fb_readers (unit, uid, name, acc) values (p_unit, p_uid, v_name, v_acc)
    on conflict (unit, uid) do update set name = excluded.name, acc = excluded.acc;
end $$;
create or replace function public.lk_fb_readers_list(p_unit text) returns setof public.lk_fb_readers
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fb_reader(p_unit) then raise exception 'Nur Empfänger-Geräte'; end if;
  return query select * from lk_fb_readers where unit = p_unit;
end $$;

create or replace function public.lk_fb_add(p_unit text, p_data jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_ok(p_unit) then raise exception 'Nur freigegebene Geräte der Einheit'; end if;
  if coalesce(p_data->>'e2e', '') <> '1' or octet_length(p_data::text) > 900000 then raise exception 'Meldung ungültig oder zu groß'; end if;
  -- Schutz vor Missbrauch: höchstens 30 Meldungen je Gerät und Tag, 500 je Einheit
  if (select count(*) from lk_feedback where unit = p_unit and uid = auth.uid() and created > now() - interval '1 day') >= 30
    then raise exception 'Zu viele Meldungen heute – bitte morgen erneut senden'; end if;
  if (select count(*) from lk_feedback where unit = p_unit) >= 500
    then raise exception 'Speicher für Meldungen voll – bitte erledigte Meldungen löschen'; end if;
  insert into lk_feedback (unit, uid, data) values (p_unit, auth.uid(), p_data);
end $$;

create or replace function public.lk_fb_list(p_unit text) returns setof public.lk_feedback
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fb_reader(p_unit) then raise exception 'Nur Empfänger-Geräte'; end if;
  return query select * from lk_feedback where unit = p_unit order by created desc;
end $$;

-- p_status: 'open', 'done' oder 'delete'
create or replace function public.lk_fb_set(p_unit text, p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fb_reader(p_unit) then raise exception 'Nur Empfänger-Geräte'; end if;
  if p_status = 'delete' then delete from lk_feedback where unit = p_unit and id = p_id;
  elsif p_status in ('open', 'done') then update lk_feedback set status = p_status where unit = p_unit and id = p_id;
  else raise exception 'Status ungültig'; end if;
end $$;
revoke execute on function public.lk_fb_add(text, jsonb), public.lk_fb_list(text), public.lk_fb_set(text, uuid, text),
  public.lk_fb_status(text), public.lk_fb_grant(text, uuid, boolean), public.lk_fb_readers_list(text), public.lk_fb_reader(text) from public, anon;
grant execute on function public.lk_fb_add(text, jsonb), public.lk_fb_list(text), public.lk_fb_set(text, uuid, text),
  public.lk_fb_status(text), public.lk_fb_grant(text, uuid, boolean), public.lk_fb_readers_list(text) to authenticated;

-- Benutzerkonten (v97): Admins legen Konten an. Nach 5 falschen Passwörtern wird das Konto gesperrt (15 min, dann länger).
drop function if exists public.lk_acc_create(text, text, text, text, jsonb);
drop function if exists public.lk_acc_create(text, text, text, text, jsonb, text, text);
-- p_temp: Startpasswort, beim ersten Anmelden muss ein eigenes festgelegt werden
create or replace function public.lk_acc_create(p_unit text, p_login text, p_name text, p_proof text, p_blob jsonb, p_role text, p_kind text, p_temp boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Konten anlegen darf nur ein Admin'; end if;
  if length(coalesce(p_login, '')) < 3 or length(coalesce(p_proof, '')) < 40 then raise exception 'Angaben ungültig'; end if;
  if p_role not in ('admin', 'lead') or p_kind not in ('person', 'device') then raise exception 'Rolle oder Kontoart ungültig'; end if;
  if exists (select 1 from lk_accounts where login = p_login) then raise exception 'Kontoname schon vergeben'; end if;
  insert into lk_accounts (login, unit, name, proof, blob, role, kind, must_change)
  values (p_login, p_unit, p_name, encode(sha256(convert_to(p_proof, 'UTF8')), 'hex'), p_blob, p_role, p_kind, coalesce(p_temp, false));
end $$;

create or replace function public.lk_acc_list(p_unit text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  return coalesce((select json_agg(json_build_object('login', a.login, 'name', a.name, 'role', a.role, 'kind', a.kind,
    'disabled', a.disabled, 'must_change', a.must_change, 'plans_offline', a.plans_offline, 'created', a.created, 'last_login', a.last_login, 'locked', a.locked_until > now(),
    'mine', exists (select 1 from lk_members m where m.unit = p_unit and m.uid = auth.uid() and m.acc = a.login),
    'devices', (select count(*) from lk_members m where m.unit = p_unit and m.acc = a.login)) order by a.kind desc, a.name)
    from lk_accounts a where a.unit = p_unit), '[]'::json);
end $$;

-- Es muss immer ein aktiver Admin bleiben
create or replace function public.lk_acc_last_admin(p_unit text, p_login text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from lk_accounts where unit = p_unit and login = p_login and role = 'admin' and not disabled)
    and (select count(*) from lk_accounts where unit = p_unit and role = 'admin' and not disabled) = 1 $$;

-- Konto löschen: alle damit angemeldeten Geräte verlieren sofort den Zugriff
create or replace function public.lk_acc_delete(p_unit text, p_login text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if exists (select 1 from lk_members where unit = p_unit and uid = auth.uid() and acc = p_login) then raise exception 'Das eigene Konto kann nicht gelöscht werden'; end if;
  if lk_acc_last_admin(p_unit, p_login) then raise exception 'Der letzte Admin kann nicht gelöscht werden'; end if;
  delete from lk_members where unit = p_unit and acc = p_login;
  delete from lk_accounts where unit = p_unit and login = p_login;
end $$;

-- Rolle ändern oder Konto sperren/entsperren (wirkt sofort auf allen Geräten des Kontos)
create or replace function public.lk_acc_update(p_unit text, p_login text, p_role text, p_disabled boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if p_role not in ('admin', 'lead') then raise exception 'Rolle ungültig'; end if;
  if not exists (select 1 from lk_accounts where unit = p_unit and login = p_login) then raise exception 'Konto unbekannt'; end if;
  if (p_role <> 'admin' or p_disabled) and lk_acc_last_admin(p_unit, p_login) then raise exception 'Es muss mindestens ein aktiver Admin bleiben'; end if;
  if p_role <> 'admin' and exists (select 1 from lk_members where unit = p_unit and uid = auth.uid() and acc = p_login)
    then raise exception 'Das eigene Konto kann nicht herabgestuft werden'; end if;
  if p_disabled and exists (select 1 from lk_members where unit = p_unit and uid = auth.uid() and acc = p_login) then raise exception 'Das eigene Konto kann nicht gesperrt werden'; end if;
  update lk_accounts set role = p_role, disabled = p_disabled where unit = p_unit and login = p_login;
  update lk_members set role = p_role, updated = now() where unit = p_unit and acc = p_login and role <> 'guest';
end $$;

-- Admin vergibt ein neues Passwort (Passwort vergessen). p_logout: alle Geräte des Kontos abmelden.
drop function if exists public.lk_acc_reset(text, text, text, jsonb, boolean);
create or replace function public.lk_acc_reset(p_unit text, p_login text, p_proof text, p_blob jsonb, p_logout boolean default false, p_temp boolean default false) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  if length(coalesce(p_proof, '')) < 40 or p_blob is null then raise exception 'Angaben ungültig'; end if;
  update lk_accounts set proof = encode(sha256(convert_to(p_proof, 'UTF8')), 'hex'), blob = p_blob, fails = 0, locked_until = null,
    must_change = coalesce(p_temp, false)
  where unit = p_unit and login = p_login;
  if not found then raise exception 'Konto unbekannt'; end if;
  if p_logout then delete from lk_members where unit = p_unit and acc = p_login and uid <> auth.uid(); end if;
end $$;

-- Eigenes Passwort ändern (nur auf einem Gerät, das mit diesem Konto angemeldet ist, und mit dem alten Passwort)
create or replace function public.lk_acc_passwd(p_login text, p_old text, p_proof text, p_blob jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare a lk_accounts;
begin
  select * into a from lk_accounts where login = p_login for update;
  if not found or a.disabled or not exists (select 1 from lk_members where unit = a.unit and uid = auth.uid() and acc = p_login and status = 'ok')
    then raise exception 'Nur auf einem mit diesem Konto angemeldeten Gerät'; end if;
  if a.proof <> encode(sha256(convert_to(p_old, 'UTF8')), 'hex') then perform pg_sleep(0.5); raise exception 'Bisheriges Passwort falsch'; end if;
  if length(coalesce(p_proof, '')) < 40 or p_blob is null then raise exception 'Angaben ungültig'; end if;
  update lk_accounts set proof = encode(sha256(convert_to(p_proof, 'UTF8')), 'hex'), blob = p_blob, must_change = false where login = p_login;
end $$;

-- Anmelden: bei Erfolg bekommt das Gerät die Rolle des Kontos und den verschlüsselten Schlüssel
drop function if exists public.lk_acc_login(text, text, text);
create or replace function public.lk_acc_login(p_login text, p_proof text, p_dev text) returns json
language plpgsql security definer set search_path = public as $$
declare a lk_accounts; un lk_units; m lk_members;
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  select * into a from lk_accounts where login = p_login for update;
  if not found then perform pg_sleep(0.5); return json_build_object('error', 'Name oder Passwort falsch'); end if;
  if a.locked_until > now() then
    return json_build_object('error', 'Konto nach mehreren Fehlversuchen gesperrt bis ' || to_char(a.locked_until at time zone 'Europe/Berlin', 'HH24:MI') || ' Uhr'); end if;
  if a.proof <> encode(sha256(convert_to(p_proof, 'UTF8')), 'hex') then
    update lk_accounts set fails = fails + 1,
      locked_until = case when fails + 1 >= 5 then now() + interval '15 minutes' * power(2, least(fails + 1 - 5, 6)) else null end
    where login = p_login;
    perform pg_sleep(0.5);
    return json_build_object('error', 'Name oder Passwort falsch');
  end if;
  if a.disabled then return json_build_object('error', 'Dieses Konto ist gesperrt – bitte an einen Admin wenden'); end if;
  update lk_accounts set fails = 0, locked_until = null, last_login = now() where login = p_login;
  select * into m from lk_members where unit = a.unit and uid = auth.uid();
  if found and m.status = 'blocked' then return json_build_object('error', 'Dieses Gerät ist für die Einheit gesperrt'); end if;
  insert into lk_members (unit, uid, name, role, status, acc) values (a.unit, auth.uid(), coalesce(nullif(p_dev, ''), a.name), a.role, 'ok', a.login)
  on conflict (unit, uid) do update set role = a.role, status = 'ok', acc = a.login, name = excluded.name, updated = now();
  -- war dieses Gerät schon Empfänger der Rückmeldungen, gilt das künftig für das Konto
  update lk_fb_readers set acc = a.login where unit = a.unit and uid = auth.uid() and acc is null;
  select * into un from lk_units where id = a.unit;
  return json_build_object('unit', a.unit, 'unit_name', un.name, 'name', a.name, 'blob', a.blob,
    'role', a.role, 'kind', a.kind, 'must_change', a.must_change, 'prefs', case when a.kind = 'device' then a.prefs end);
end $$;

-- Gerätekonten: Einstellungen (Fahrzeug, Name …) verschlüsselt im Konto, damit eine Neuinstallation sofort eingerichtet ist
create or replace function public.lk_acc_prefs(p_unit text, p_blob jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if coalesce(p_blob->>'e2e', '') <> '1' or octet_length(p_blob::text) > 20000 then raise exception 'Daten ungültig'; end if;
  update lk_accounts set prefs = p_blob where kind = 'device'
    and login = (select acc from lk_members where unit = p_unit and uid = auth.uid());
end $$;

-- Stand für dieses Gerät: Rolle, Konto, gibt es schon einen Admin, wie viele alte Stammgeräte sind noch verbunden
create or replace function public.lk_info(p_unit text) returns json
language plpgsql stable security definer set search_path = public as $$
declare m lk_members; un lk_units;
begin
  select * into m from lk_members where unit = p_unit and uid = auth.uid();
  select * into un from lk_units where id = p_unit;
  if m.uid is null or un.id is null then return json_build_object('role', null); end if;
  return json_build_object('role', lk_role(p_unit), 'acc', m.acc, 'links_off', un.links_off,
    'kind', (select kind from lk_accounts where login = m.acc),
    'has_admin', exists (select 1 from lk_accounts where unit = p_unit and role = 'admin' and not disabled),
    'legacy', case when lk_fixed(p_unit) then (select count(*) from lk_members where unit = p_unit and role = 'fixed' and status = 'ok') end);
end $$;

-- Alte Stammgerät-Links abschalten (nach dem Umzug aller Geräte auf Konten). Nur ein Admin mit Konto.
create or replace function public.lk_links_off(p_unit text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(lk_role(p_unit), '') <> 'admin' then raise exception 'Nur ein Admin mit Benutzerkonto'; end if;
  update lk_units set links_off = p_on, fixed_key = case when p_on then lk_key() else fixed_key end where id = p_unit;
end $$;

revoke execute on function public.lk_acc_create(text, text, text, text, jsonb, text, text, boolean), public.lk_acc_list(text),
  public.lk_acc_delete(text, text), public.lk_acc_login(text, text, text), public.lk_acc_update(text, text, text, boolean),
  public.lk_acc_reset(text, text, text, jsonb, boolean, boolean), public.lk_acc_passwd(text, text, text, jsonb), public.lk_acc_prefs(text, jsonb),
  public.lk_info(text), public.lk_links_off(text, boolean), public.lk_acc_last_admin(text, text),
  public.lk_role(text), public.lk_admin(text) from public, anon;
grant execute on function public.lk_acc_create(text, text, text, text, jsonb, text, text, boolean), public.lk_acc_list(text),
  public.lk_acc_delete(text, text), public.lk_acc_login(text, text, text), public.lk_acc_update(text, text, text, boolean),
  public.lk_acc_reset(text, text, text, jsonb, boolean, boolean), public.lk_acc_passwd(text, text, text, jsonb), public.lk_acc_prefs(text, jsonb),
  public.lk_info(text), public.lk_links_off(text, boolean), public.lk_role(text), public.lk_admin(text) to authenticated;

-- Feuerwehrpläne zentral (v100, v121): Anlegen, ändern und löschen nur Admins und Führungskräfte mit Personenkonto.
-- Objektdaten (lk_plans.meta) und PDF (Storage-Bucket lk-plans, Pfad <Einheit>/<Plan>) sind mit dem Einheitsschlüssel
-- Ende-zu-Ende-verschlüsselt. Alle Geräte der Einheit halten die Pläne offline; Gerätekonten mit „Pläne offline“ aus und
-- Gäste sehen nur Pläne, die für den laufenden Einsatz freigegeben sind (lk_plan_share, wird bei Einsatzende geleert).
alter table public.lk_accounts add column if not exists plans_offline boolean not null default true;
create table if not exists public.lk_plans (
  unit text not null references public.lk_units(id) on delete cascade,
  id text not null, meta jsonb, size bigint not null default 0,
  u bigint not null, deleted boolean not null default false, by_name text not null default '',
  primary key (unit, id));
create table if not exists public.lk_plan_share (
  unit text not null references public.lk_units(id) on delete cascade,
  id text not null, created timestamptz not null default now(), primary key (unit, id));
alter table public.lk_plans enable row level security;
alter table public.lk_plan_share enable row level security;
revoke all on public.lk_plans, public.lk_plan_share from anon, authenticated;
grant select, insert, update, delete on public.lk_plans to authenticated;
grant select on public.lk_plan_share to authenticated;

-- Pläne anlegen, ändern und löschen (in der Verwaltung): Admin (auch altes Stammgerät) oder Führungskraft mit Personenkonto
create or replace function public.lk_plan_edit(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.lk_role(p_unit) in ('admin', 'fixed'), false)
    or (public.lk_role(p_unit) = 'lead' and exists (select 1 from lk_members m join lk_accounts a on a.login = m.acc
      where m.unit = p_unit and m.uid = auth.uid() and a.kind = 'person')) $$;
-- Anlegen: gleiche Rechte (bis v120 durften das auch Tablets mit Gerätekonto)
create or replace function public.lk_plan_add(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_plan_edit(p_unit) $$;
-- Alle Pläne offline: Mitglieder der Einheit, außer Gerätekonten mit „Pläne offline“ aus
create or replace function public.lk_plan_all(p_unit text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_fixed(p_unit) and not exists (select 1 from lk_members m join lk_accounts a on a.login = m.acc
    where m.unit = p_unit and m.uid = auth.uid() and a.kind = 'device' and not a.plans_offline) $$;
create or replace function public.lk_plan_read(p_unit text, p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.lk_plan_all(p_unit) or (public.lk_ok(p_unit) and exists (select 1 from lk_plan_share s where s.unit = p_unit and s.id = p_id)) $$;

drop policy if exists "lk plans read" on public.lk_plans;
create policy "lk plans read" on public.lk_plans for select to authenticated using (public.lk_plan_read(unit, id));
drop policy if exists "lk plans add" on public.lk_plans;
create policy "lk plans add" on public.lk_plans for insert to authenticated with check (public.lk_plan_add(unit) and (not deleted or public.lk_plan_edit(unit)));
drop policy if exists "lk plans edit" on public.lk_plans;
create policy "lk plans edit" on public.lk_plans for update to authenticated using (public.lk_plan_edit(unit)) with check (public.lk_plan_edit(unit));
drop policy if exists "lk plans del" on public.lk_plans;
create policy "lk plans del" on public.lk_plans for delete to authenticated using (public.lk_plan_edit(unit));
drop policy if exists "lk plan share" on public.lk_plan_share;
create policy "lk plan share" on public.lk_plan_share for select to authenticated using (public.lk_ok(unit));

-- Rechte dieses Geräts (für die Anzeige in der App; durchgesetzt wird serverseitig über die Regeln oben)
create or replace function public.lk_plan_rights(p_unit text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('edit', public.lk_plan_edit(p_unit), 'add', public.lk_plan_add(p_unit), 'all', public.lk_plan_all(p_unit), 'ok', public.lk_ok(p_unit)) $$;

-- Plan des laufenden Einsatzes für Gäste (und Geräte ohne Offline-Pläne) freigeben. p_ids: alle für diesen Einsatz freigegebenen Pläne.
create or replace function public.lk_plan_share_set(p_unit text, p_ids text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  if not exists (select 1 from lk_items where unit = p_unit and room = p_unit || ':unit' and id = 'active' and not deleted)
    then raise exception 'Kein laufender Einsatz'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 5 then raise exception 'Höchstens 5 Pläne je Einsatz'; end if;
  delete from lk_plan_share where unit = p_unit and not (id = any(coalesce(p_ids, '{}')));
  insert into lk_plan_share (unit, id) select p_unit, x from unnest(coalesce(p_ids, '{}')) x
    where exists (select 1 from lk_plans p where p.unit = p_unit and p.id = x and not p.deleted) on conflict do nothing;
end $$;

-- Admin: „Pläne offline speichern“ je Gerätekonto
create or replace function public.lk_acc_plans(p_unit text, p_login text, p_on boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not lk_admin(p_unit) then raise exception 'Nur Admins'; end if;
  update lk_accounts set plans_offline = p_on where unit = p_unit and login = p_login and kind = 'device';
  if not found then raise exception 'Gerätekonto unbekannt'; end if;
end $$;

revoke execute on function public.lk_plan_add(text), public.lk_plan_edit(text), public.lk_plan_all(text), public.lk_plan_read(text, text), public.lk_plan_rights(text),
  public.lk_plan_share_set(text, text[]), public.lk_acc_plans(text, text, boolean) from public, anon;
grant execute on function public.lk_plan_add(text), public.lk_plan_edit(text), public.lk_plan_all(text), public.lk_plan_read(text, text), public.lk_plan_rights(text),
  public.lk_plan_share_set(text, text[]), public.lk_acc_plans(text, text, boolean) to authenticated;

-- Speicher für die (verschlüsselten) PDF-Dateien: privat, höchstens 50 MB je Datei (Grenze des Gratis-Tarifs)
insert into storage.buckets (id, name, public, file_size_limit)
  values ('lk-plans', 'lk-plans', false, 52428800) on conflict (id) do update set public = false, file_size_limit = 52428800;
drop policy if exists "lk plans file read" on storage.objects;
create policy "lk plans file read" on storage.objects for select to authenticated
  using (bucket_id = 'lk-plans' and public.lk_plan_read(split_part(name, '/', 1), split_part(name, '/', 2)));
drop policy if exists "lk plans file add" on storage.objects;
create policy "lk plans file add" on storage.objects for insert to authenticated
  with check (bucket_id = 'lk-plans' and public.lk_plan_add(split_part(name, '/', 1)));
drop policy if exists "lk plans file edit" on storage.objects;
create policy "lk plans file edit" on storage.objects for update to authenticated
  using (bucket_id = 'lk-plans' and public.lk_plan_edit(split_part(name, '/', 1)))
  with check (bucket_id = 'lk-plans' and public.lk_plan_edit(split_part(name, '/', 1)));
drop policy if exists "lk plans file del" on storage.objects;
create policy "lk plans file del" on storage.objects for delete to authenticated
  using (bucket_id = 'lk-plans' and public.lk_plan_edit(split_part(name, '/', 1)));

-- Gemeinsame Einsatzdoku (v144): Tagebuch, Fotos, Protokolle, Einsatzdaten, Logfile und Berichte je Einsatz (doc), in Teilen (id).
-- Alles Ende-zu-Ende-verschlüsselt, bleibt nach dem Einsatz für die Berichtsverwaltung liegen. Nur Admins und Führungskräfte
-- (auch Fahrzeugtablets), keine Gäste. Ganze Einsätze löschen nur Admins und Führungskräfte mit Personenkonto.
create table if not exists public.lk_doku (
  unit text not null references public.lk_units(id) on delete cascade,
  doc text not null, id text not null, data jsonb,
  u bigint not null, deleted boolean not null default false,
  primary key (unit, doc, id));
alter table public.lk_doku enable row level security;
revoke all on public.lk_doku from anon, authenticated;
grant select, insert, update, delete on public.lk_doku to authenticated;
drop policy if exists "lk doku read" on public.lk_doku;
create policy "lk doku read" on public.lk_doku for select to authenticated using (public.lk_fixed(unit));
drop policy if exists "lk doku add" on public.lk_doku;
create policy "lk doku add" on public.lk_doku for insert to authenticated
  with check (public.lk_fixed(unit) and (id <> 'head' or not deleted or public.lk_plan_edit(unit)));
-- Gelöschter Einsatz (Zeile head) lässt sich nicht wieder anlegen, sonst käme er vom nächsten Tablet zurück
drop policy if exists "lk doku edit" on public.lk_doku;
create policy "lk doku edit" on public.lk_doku for update to authenticated
  using (public.lk_fixed(unit) and (id <> 'head' or not deleted))
  with check (public.lk_fixed(unit) and (id <> 'head' or not deleted or public.lk_plan_edit(unit)));
drop policy if exists "lk doku del" on public.lk_doku;
create policy "lk doku del" on public.lk_doku for delete to authenticated using (public.lk_plan_edit(unit));

-- Fotos und Kartenbilder der Doku: Pfad <Einheit>/<Einsatz>/<Datei>, höchstens 20 MB je Datei
insert into storage.buckets (id, name, public, file_size_limit)
  values ('lk-doku', 'lk-doku', false, 20971520) on conflict (id) do update set public = false, file_size_limit = 20971520;
drop policy if exists "lk doku file read" on storage.objects;
create policy "lk doku file read" on storage.objects for select to authenticated
  using (bucket_id = 'lk-doku' and public.lk_fixed(split_part(name, '/', 1)));
drop policy if exists "lk doku file add" on storage.objects;
create policy "lk doku file add" on storage.objects for insert to authenticated
  with check (bucket_id = 'lk-doku' and public.lk_fixed(split_part(name, '/', 1)));
drop policy if exists "lk doku file edit" on storage.objects;
create policy "lk doku file edit" on storage.objects for update to authenticated
  using (bucket_id = 'lk-doku' and public.lk_fixed(split_part(name, '/', 1)))
  with check (bucket_id = 'lk-doku' and public.lk_fixed(split_part(name, '/', 1)));
drop policy if exists "lk doku file del" on storage.objects;
create policy "lk doku file del" on storage.objects for delete to authenticated
  using (bucket_id = 'lk-doku' and public.lk_fixed(split_part(name, '/', 1)));
-- Belegter Speicher aller Dateien (der Gratis-Tarif hat 1 GB, Pläne und Fotos teilen ihn sich)
create or replace function public.lk_doku_space(p_unit text) returns bigint
language plpgsql stable security definer set search_path = public as $$
begin
  if not lk_fixed(p_unit) then raise exception 'Nur Mitglieder der Einheit'; end if;
  return (select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o);
end $$;
revoke execute on function public.lk_doku_space(text) from public, anon;
grant execute on function public.lk_doku_space(text) to authenticated;`;

const BROADCAST_MAX = 120000;   // größere Teile (z. B. Kartenbild) nur als Hinweis senden, Daten aus der Tabelle holen
let sb = null, chan = null, room = null, unit = null, eid = null, hashes = {}, timer = null, retry = null, peers = 0, state = 'off';
let gen = 0;               // zählt bei jedem Verbinden/Trennen hoch: Antworten aus der Zeit davor gehören zu einem anderen Einsatz
let sending = new Map();   // Teile, die gerade hochgeladen werden: Kennung → Zeitstempel
const PAGE = 500;          // Supabase liefert je Abfrage höchstens 1.000 Zeilen, ohne Hinweis auf den Rest

// ---------------------------------------------------------------- Hilfen
const loadHashes = id => { try { return JSON.parse(localStorage.getItem('lk:sync:' + id)) || {}; } catch { return {}; } };
// Merker nie ohne den Einsatz selbst speichern: Sonst hält das Tablet nach dem nächsten Öffnen fehlende Teile
// für hier gelöscht und löscht sie für alle.
const saveHashes = () => {
  if (!eid || unsaved.has(eid)) return;
  try { localStorage.setItem('lk:sync:' + eid, JSON.stringify(hashes)); } catch { setState('err', FULL); }
};
const FULL = 'Speicher voll – bitte alte Einsätze exportieren und löschen';
const entry = (kind, data, u, h = H(data)) => (mergeable(kind) ? [h, u, fieldMarks(data)] : [h, u]);
// Alle Zeilen in Blöcken holen. query() liefert jedes Mal eine neue Abfrage, die auch die Spalte id enthält.
export async function allRows(query) {
  const out = [];
  for (;;) {
    const q = query();
    if (out.length) q.gt('id', out[out.length - 1].id);
    const { data, error } = await q.order('id').limit(PAGE);
    if (error) return { data: null, error };
    out.push(...data);
    if (data.length < PAGE) return { data: out, error: null };
  }
}
export const configured = () => {
  // Ohne eigene Zugangsdaten gilt die fest eingetragene Verbindung der Wehr (js/config.js)
  if (!(prefs.sb && prefs.sb.url && prefs.sb.key) && SB_DEFAULT.url && SB_DEFAULT.key) prefs.sb = { ...SB_DEFAULT };
  return !!(prefs.sb && prefs.sb.url && prefs.sb.key);
};

export async function lib() {
  if (window.supabase?.createClient) return window.supabase;
  await new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = window.__lkLegacy ? 'vendor/supabase/supabase.legacy.js' : 'vendor/supabase/supabase.js'; s.onload = res; s.onerror = rej; document.head.append(s);
  });
  return window.supabase;
}
// Ein gemeinsamer Client; jedes Gerät meldet sich einmalig anonym an (eigene, dauerhafte Geräte-ID)
let shared = null, authP = null;
// Verständliche Fehlermeldung für die Einrichtung
export function sbError(err) {
  const m = String(err?.message || err || '');
  if (/anonymous sign-ins are disabled/i.test(m)) return 'Anonyme Anmeldungen sind in Supabase aus (Authentication › Sign In / Providers › „Allow anonymous sign-ins“ einschalten und speichern).';
  if (/invalid api key|no api key|apikey|jwt|401/i.test(m)) return 'Der Key passt nicht – bitte den „publishable“ Key (sb_publishable_…) neu kopieren.';
  if (/load failed|failed to fetch|networkerror|network request failed|content security/i.test(m) || !m)
    return navigator.onLine === false ? 'Keine Internetverbindung.' : 'Supabase nicht erreichbar – bitte die Project URL prüfen (Form https://xxxx.supabase.co).';
  if (/permissions to (read|write)|unauthorized/i.test(m)) return 'Keine Berechtigung für den Live-Kanal – das SQL der App im Supabase SQL Editor erneut ausführen (Verwaltung › Technik).';
  if (/rate limit|too many/i.test(m)) return 'Zu viele Anmeldungen in kurzer Zeit – bitte in einer Stunde erneut versuchen.';
  return m;
}
// Project URL aus verschiedenen Eingaben ableiten (Dashboard-Link, Projekt-ID, URL mit Pfad)
export function normUrl(v) {
  v = String(v || '').trim();
  const ref = v.match(/dashboard\/project\/([a-z0-9]{15,30})/i)?.[1] || v.match(/^https?:\/\/([a-z0-9]{15,30})\.supabase\.co/i)?.[1] || v.match(/^([a-z0-9]{15,30})$/i)?.[1];
  return ref ? `https://${ref.toLowerCase()}.supabase.co` : null;
}
// Zugangsdaten als Link/QR-Code (#sb=…): nur Project URL + publishable Key, beides ist öffentlich unbedenklich
export function parseSetup(text) {
  const m = String(text || '').match(/[#&?]sb=([^&\s]+)/); if (!m) return null;
  try { const [u, key] = atob(decodeURIComponent(m[1])).split('|'); const url = normUrl(u); return url && key ? { url, key } : null; } catch { return null; }
}
export async function api() {
  await lib();
  const cfg = prefs.sb.url + '|' + prefs.sb.key;
  if (!shared || shared._cfg !== cfg) {
    shared = window.supabase.createClient(prefs.sb.url, prefs.sb.key, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'lk-auth' },
      realtime: { params: { eventsPerSecond: 10 } },
    });
    shared._cfg = cfg; authP = null;
  }
  if (!authP) authP = (async () => {
    let s = (await shared.auth.getSession()).data?.session;
    if (!s) { const r = await shared.auth.signInAnonymously(); if (r.error) throw r.error; s = r.data.session; }
    try { await shared.realtime.setAuth(s.access_token); } catch {}
    shared.auth.onAuthStateChange((_e, ss) => { if (ss) try { shared.realtime.setAuth(ss.access_token); } catch {} });
    return s.user.id;
  })().catch(e => { authP = null; throw e; });
  shared._uid = await authP;
  return shared;
}
// Live-Kanal sofort und vollständig lösen. supabase.removeChannel() ist asynchron und gibt bei gleichem
// Kanalnamen bis zum Abschluss den ALTEN Kanal zurück (bei toter Verbindung nach dem Standby für immer) –
// dann bleibt das Tablet ohne Live-Verbindung („nicht erreichbar“, keine Tablets online).
export function dropChannel(c) {
  if (!c) return;
  try { c.unsubscribe().catch(() => {}); } catch {}   // Abmeldung beim Server (wird sofort gesendet, falls verbunden)
  try { c.teardown(); } catch {}
  try { if (shared?.realtime?.channels) shared.realtime.channels = shared.realtime.channels.filter(x => x !== c); } catch {}
}
export function newRoom() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789', b = crypto.getRandomValues(new Uint8Array(24));
  return [...b].map(x => a[x % a.length]).join('').replace(/(.{6})(?=.)/g, '$1-');
}

// ---------------------------------------------------------------- Einsatz <-> Einzelteile
export function items(e) {
  const m = new Map();
  m.set('meta', { kind: 'meta', data: { title: e.title, ort: e.ort || '', stichwort: e.stichwort || '', created: e.created, base: e.map.base, floors: e.floors.map(f => f.id), north: e.north || 0, objPlan: e.objPlan || null, level: e.level || 'gross', ziel: e.ziel || null, afs: !!e.afs, ...(e.ueb ? { ueb: e.ueb } : {}), ...(e.closed ? { closed: e.closed } : {}), ...(e.auf ? { auf: e.auf } : {}) } });
  for (const j of e.jobs || []) m.set('j:' + j.id, { kind: 'job', data: j });
  for (const f of e.forces || []) m.set('k:' + f.id, { kind: 'force', data: f });
  for (const s of e.sections || []) m.set('s:' + s.id, { kind: 'section', data: s });
  if (e.el && Object.keys(e.el).length) m.set('el', { kind: 'el', data: e.el });
  if (e.weather) m.set('wx', { kind: 'wx', data: e.weather });
  for (const o of e.map.objects) m.set('o:' + o.id, { kind: 'obj', data: o });
  for (const l of e.log) m.set('l:' + l.id, { kind: 'log', data: l });
  for (const f of e.floors) m.set('f:' + f.id, { kind: 'floor', data: f });
  if (e.map.image) m.set('img', { kind: 'img', data: e.map.image });
  for (const [fid, bg] of Object.entries(e.floorBg || {})) m.set('fb:' + fid, { kind: 'fbg', data: bg });
  return m;
}
function put(arr, id, r) {
  const i = arr.findIndex(x => x.id === id);
  if (r.deleted) { if (i >= 0) arr.splice(i, 1); }
  else if (i >= 0) arr[i] = r.data; else arr.push(r.data);
}
function applyRow(e, r) {
  const c = r.id.indexOf(':'), p = c < 0 ? r.id : r.id.slice(0, c), id = c < 0 ? null : r.id.slice(c + 1);
  if (p === 'meta' && !r.deleted) {
    const d = r.data;
    Object.assign(e, { title: d.title, ort: d.ort, stichwort: d.stichwort, created: d.created });
    e.map.base = d.base || e.map.base; e._order = d.floors;
    if (d.north != null) e.north = d.north;
    if (d.objPlan !== undefined) e.objPlan = d.objPlan;
    if (d.level) e.level = d.level;
    if (d.ziel) e.ziel = d.ziel;
    if (d.afs) e.afs = true;
    if (d.ueb) e.ueb = d.ueb;
    // Abgeschlossen bleibt abgeschlossen, bis ein Admin wieder öffnet; der jüngere Zeitpunkt gilt
    if (d.auf > (e.auf || 0)) e.auf = d.auf;
    const zu = Math.max(e.closed || 0, d.closed || 0);
    if (zu > (e.auf || 0)) e.closed = zu; else delete e.closed;
  } else if (p === 'o') put(e.map.objects, id, r);
  else if (p === 'l') put(e.log, id, r);
  else if (p === 'f') put(e.floors, id, r);
  else if (p === 'k') put(e.forces ||= [], id, r);
  else if (p === 'j') put(e.jobs ||= [], id, r);
  else if (p === 's') put(e.sections ||= [], id, r);
  else if (p === 'el') e.el = r.deleted ? {} : r.data;
  else if (p === 'wx') { if (r.deleted) delete e.weather; else { e.weather = r.data; logWeather(e, r.data); } }
  else if (p === 'fb') { e.floorBg ||= {}; if (r.deleted) delete e.floorBg[id]; else e.floorBg[id] = r.data; }
  else if (p === 'img') { if (r.deleted) delete e.map.image; else e.map.image = r.data; }
}
function finish(e) {
  const o = e._order; delete e._order;
  if (o) e.floors.sort((a, b) => (o.indexOf(a.id) + 1 || 999) - (o.indexOf(b.id) + 1 || 999));
  if (!e.floors.length) e.floors.push(blankFloor('EG'));
}

// ---------------------------------------------------------------- Verbindung
export async function connect(e) {
  disconnect();
  if (!e?.sync?.room || !e.sync.unit || !configured()) return setState('off');
  eid = e.id; room = e.sync.room; unit = e.sync.unit; hashes = loadHashes(eid);
  setState('busy');
  const g = gen;
  let c;
  try { c = await api(); } catch (err) { if (g === gen) setState('err', sbError(err)); return; }
  if (g !== gen) return;
  sb = c;
  chan = sb.channel(`lk:${unit}:${room}`, { config: { private: true, broadcast: { self: false }, presence: { key: uid() } } });
  chan.on('broadcast', { event: 'rows' }, ({ payload }) => { if (g === gen) receiveSealed(payload.rows); });
  chan.on('broadcast', { event: 'doku' }, () => { if (g === gen) window.dispatchEvent(new Event('lk:doku')); });
  chan.on('presence', { event: 'sync' }, () => { peers = Object.keys(chan.presenceState()).length; badge(); });
  const ch = chan; let first = true;
  // Bei jeder (Wieder-)Anmeldung am Live-Kanal nachholen, was in der Zwischenzeit verpasst wurde
  chan.subscribe(st => {
    if (st !== 'SUBSCRIBED' || ch !== chan) return;
    chan.track({ t: Date.now() }).catch(() => {});
    if (first) first = false; else catchUp();
  });
  if (await pull()) await push();
}
// Abgleich mit der Tabelle: nur Kennung + Zeitstempel laden, geänderte Teile nachholen. Live-Hinweise können
// verloren gehen (Standby, Funkloch, neu verbundener Kanal) – ohne diesen Abgleich bliebe ein Tablet dauerhaft
// auf altem Stand (z. B. fehlende Fahrzeuge auf der Karte).
let checking = false;
// Hinweis ohne Inhalt an die anderen Tablets des Einsatzes: In der gemeinsamen Doku gibt es etwas Neues (dokusync.js)
export const dokuHint = r => { if (chan && room === r) chan.send({ type: 'broadcast', event: 'doku', payload: {} }).catch(() => {}); };
async function catchUp() {
  if (!sb || !S.e || S.e.id !== eid || checking) return;
  checking = true;
  const g = gen, c = sb, rm = room;
  try {
    const { data, error } = await allRows(() => c.from('lk_items').select('id,u').eq('room', rm));
    if (error || g !== gen) return;
    const ids = data.filter(r => !hashes[r.id] || hashes[r.id][1] !== r.u).map(r => r.id);
    for (let i = 0; i < ids.length; i += 80) if (!await pull(ids.slice(i, i + 80))) return;
    await push();
  } finally { checking = false; }
}
setInterval(() => { if (document.visibilityState === 'visible') catchUp(); }, 30000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') catchUp(); });
export function disconnect() {
  gen++; sending = new Map();
  clearTimeout(timer); clearTimeout(retry);
  dropChannel(chan);
  sb = chan = room = unit = eid = null; peers = 0; setState('off');
}

// Liefert true, wenn der Stand aus der Tabelle vollständig übernommen ist. Nur dann darf hochgeladen werden.
async function pull(ids) {
  if (!sb) return false;
  const g = gen, c = sb, rm = room;
  const { data, error } = await allRows(() => { const q = c.from('lk_items').select('id,kind,data,u,deleted').eq('room', rm); return ids ? q.in('id', ids) : q; });
  if (g !== gen) return false;
  if (error) { setState('err', error.message); scheduleRetry(); return false; }
  return receiveSealed(data, true);
}
async function receiveSealed(rows, fromDb = false) {
  const g = gen;
  const { rows: plain, bad } = await E2E.openRows(rows);
  if (g !== gen) return false;   // inzwischen anderer Einsatz geöffnet
  if (bad) setState('err', 'Daten nicht lesbar – Schlüssel der Einheit passt nicht');
  receive(plain, fromDb);
  return true;
}

function receive(rows, fromDb = false) {
  if (!S.e || S.e.id !== eid || !rows?.length) return;
  const refs = [];
  let changed = false, merged = false;
  const war = S.e.closed;
  const applied = [], lost = [], local = items(S.e);
  for (const r of rows) {
    if (r.ref && !fromDb) { if (!hashes[r.id] || hashes[r.id][1] < r.u) refs.push(r.id); continue; }
    const k = hashes[r.id];
    // Live: nur Neueres übernehmen. Aus der Tabelle: jeder andere Stand ist der gültige (dort gewinnt das letzte Speichern,
    // auch wenn die Uhr des anderen Geräts etwas nachgeht)
    if (k && (fromDb ? k[1] === r.u : k[1] >= r.u)) continue;
    if (sending.get(r.id) === r.u) continue;   // eigene, gerade hochgeladene Änderung
    // Hier geändert, aber noch nicht hochgeladen: Feld für Feld zusammenführen statt überschreiben
    let row = r;
    const mine = local.get(r.id);
    if (mine && k && k[0] !== 'x' && H(mine.data) !== k[0] && (r.deleted || H(mine.data) !== H(r.data))) {
      if (!r.deleted && k[2] && mergeable(mine.kind)) {
        const m = merge(k[2], mine.data, r.data);
        row = { ...r, data: m.data }; merged = true;
        if (m.conflicts.length) lost.push([mine, m.conflicts]);
      } else lost.push([mine, null]);
    }
    applyRow(S.e, row);
    applied.push(row);
    hashes[r.id] = r.deleted ? ['x', r.u] : entry(r.kind, r.data, r.u);
    changed = true;
  }
  // Rückgängig-Verlauf auf den neuen Stand heben, damit "Rückgängig" keine fremden Änderungen löscht
  if (applied.length) {
    const rebase = list => list.slice(-30).map(str => { const x = JSON.parse(str); for (const r of applied) applyRow(x, r); finish(x); return JSON.stringify(x); });
    S.undo = rebase(S.undo); S.redo = rebase(S.redo);
  }
  if (refs.length) pull(refs);
  if (!changed) return;
  finish(S.e); logNeu();
  // Erst der Einsatz, dann die Merker (siehe saveHashes)
  try { saveEinsatz(S.e, true); saveHashes(); }
  catch { setState('err', FULL); toast(FULL, 8000); }
  emit();
  if (!!S.e.closed !== !!war) { S.undo = []; S.redo = []; lateHint.delete(eid); }
  if (war && !S.e.closed) toast('Der Einsatz wurde wieder geöffnet und kann bearbeitet werden.', 6000);
  if (S.e.closed && !war) toast('Der Einsatz wurde abgeschlossen. Er kann nur noch angesehen werden.', 6000);
  if (lost.length) lostHint(lost);
  if (merged) schedule();   // zusammengeführten Stand an die anderen Geräte geben
}
const FIELD_NAMES = { name: 'Name', status: 'Status', auftrag: 'Auftrag', funk: 'Funk', sec: 'Abschnitt', staerke: 'Stärke', pa: 'PA', leiter: 'Leiter', walls: 'Wände', openings: 'Türen/Fenster',
  items: 'Zeichen', title: 'Titel', ort: 'Ort', label: 'Beschriftung', text: 'Text' };
// Eigene Eingabe ging verloren, weil ein anderes Tablet dieselbe Angabe geändert hat: sagen statt still verwerfen
function lostHint(list) {
  const parts = list.map(([it, fields]) => {
    const f = fields?.map(x => FIELD_NAMES[x]).filter(Boolean);
    if (fields && !f.length) return '';   // nur interne Angaben (z. B. Zeitstempel)
    const what = it.data?.name || it.data?.label || it.data?.title || { el: 'Einsatzleitung', meta: 'Einsatzdaten', job: 'Auftrag' }[it.kind] || 'Eintrag';
    return what + (f ? ` (${f.join(', ')})` : '');
  }).filter(Boolean);
  if (parts.length) toast(`Gleichzeitig auf einem anderen Tablet geändert, dessen Stand gilt: ${parts.slice(0, 3).join(', ')}${parts.length > 3 ? ' …' : ''} – bitte prüfen`, 9000);
}

export function schedule() {
  if (!sb) return;
  clearTimeout(timer);
  timer = setTimeout(() => push(), 500);
  setState('busy');
}

// Vor dem Beenden: letzte Änderungen noch hinausgeben, höchstens ms warten
export async function flushed(ms = 5000) {
  for (const t = Date.now(); state === 'busy' && Date.now() - t < ms;) await new Promise(r => setTimeout(r, 100));
}
// Steht der Abschluss schon auf dem Server? Dann überträgt kein Tablet mehr etwas in diesen Einsatz
const sealed = () => !!(S.e.closed && hashes.meta?.[2]?.closed);
const lateHint = new Set();
async function push(checked = false) {
  if (!sb || !S.e || S.e.id !== eid) return;
  const g = gen, c = sb, its = items(S.e), rows = [], now = Date.now();
  for (const [k, v] of its) {
    const h = H(v.data);
    if (!hashes[k] || hashes[k][0] !== h) rows.push({ unit, room, id: k, kind: v.kind, data: v.data, u: now, deleted: false, _e: entry(v.kind, v.data, now, h) });
    else if (!hashes[k][2] && mergeable(v.kind)) hashes[k][2] = fieldMarks(v.data);   // Merker aus Versionen vor v118 ergänzen
  }
  for (const k of Object.keys(hashes)) if (!its.has(k) && hashes[k][0] !== 'x') rows.push({ unit, room, id: k, kind: 'del', data: null, u: now, deleted: true, _e: ['x', now] });
  if (!rows.length) return setState('ok');
  if (sealed()) {
    // Ohne Netz Eingetragenes bleibt auf diesem Tablet stehen, statt verloren zu gehen
    if (rows.some(r => r.kind !== 'wx') && !lateHint.has(eid)) { lateHint.add(eid); toast('Der Einsatz war schon abgeschlossen. Was noch nicht übertragen war, steht nur auf diesem Tablet.', 9000); }
    return setState('ok');
  }
  // Wurde der Einsatz inzwischen woanders abgeschlossen? Der Live-Hinweis darauf kann fehlen (Funkloch, Standby)
  if (!checked) {
    const { data, error } = await c.from('lk_items').select('id,u').eq('room', room).eq('id', 'meta');
    if (g !== gen) return;
    if (error) { setState(navigator.onLine === false ? 'offline' : 'err', error.message); scheduleRetry(); return; }
    if (S.e.closed && !data.length && hashes.meta) return setState('ok');   // für alle beendet, auf dem Server liegt nichts mehr
    if (data[0] && data[0].u !== hashes.meta?.[1] && !await pull(['meta'])) return;
    return g === gen ? push(true) : undefined;
  }
  let enc;
  try { enc = await Promise.all(rows.map(async ({ _e, ...r }) => ({ ...r, data: await E2E.seal(r.data) }))); }
  catch (err) { if (g === gen) setState('err', err.message); return; }
  if (g !== gen) return;
  for (const r of rows) sending.set(r.id, now);
  const { error } = await c.from('lk_items').upsert(enc);
  if (g !== gen) return;
  for (const r of rows) if (sending.get(r.id) === now) sending.delete(r.id);
  if (error) { setState(navigator.onLine === false ? 'offline' : 'err', error.message); scheduleRetry(); return; }
  for (const r of rows) hashes[r.id] = r._e;
  saveHashes();
  // Live an die anderen Geräte – große Teile nur als Hinweis
  const live = enc.map(({ room: _r, unit: _u, ...r }) => (JSON.stringify(r.data || '').length > BROADCAST_MAX ? { id: r.id, u: r.u, ref: true } : r));
  for (let i = 0; i < live.length; i += 20) chan?.send({ type: 'broadcast', event: 'rows', payload: { rows: live.slice(i, i + 20) } }).catch(() => {});
  setState('ok');
}
function scheduleRetry() { clearTimeout(retry); retry = setTimeout(() => { pull().then(ok => ok && push()); }, 15000); }
window.addEventListener('online', () => { if (sb) catchUp(); });
hooks.afterPersist = schedule;

// ---------------------------------------------------------------- Anzeige
let stateMsg = '';
function setState(s, msg = '') { state = s; stateMsg = msg; badge(); }
function badge() {
  const b = $('#syncBadge'); if (!b) return;
  b.hidden = state === 'off';
  b.dataset.state = state;
  b.innerHTML = `<span class="sdot"></span>${peers > 1 ? peers : ''}`;
  b.title = { ok: 'Synchronisiert', busy: 'Wird übertragen…', err: 'Fehler: ' + stateMsg, offline: 'Offline – wird nachgeholt' }[state] || '';
}

// Einsatz der Einheit laden (beim automatischen Einbuchen)
export async function join(code, unitId, openFn) {
  const { listEinsaetze, loadEinsatz } = await import('./state.js');
  for (const x of listEinsaetze()) { const ex = loadEinsatz(x.id); if (ex?.sync?.room === code) return openFn(ex.id); }
  let c;
  try { c = await api(); } catch (err) { return toast('Anmeldung fehlgeschlagen: ' + sbError(err), 7000); }
  const { data, error } = await allRows(() => c.from('lk_items').select('id,kind,data,u,deleted').eq('room', code));
  if (error) return toast('Fehler: ' + error.message, 5000);
  if (!data.length) return toast('Einsatz noch nicht verfügbar – bitte gleich erneut versuchen', 4000);
  const { rows: plain, bad } = await E2E.openRows(data);
  if (bad || !plain.length) return toast('Einsatzdaten nicht lesbar – bitte über einen aktuellen Einladungslink neu beitreten', 6000);
  const e = { v: 1, id: uid(), title: 'Einsatz', ort: '', stichwort: '', created: Date.now(), updated: Date.now(),
    map: { center: null, zoom: null, base: 'hybrid', objects: [] }, log: [], floors: [], sync: { room: code, unit: unitId } };
  const hs = {};
  for (const r of plain) { applyRow(e, r); hs[r.id] = r.deleted ? ['x', r.u] : entry(r.kind, r.data, r.u); }
  finish(e);
  saveEinsatz(e);
  localStorage.setItem('lk:sync:' + e.id, JSON.stringify(hs));
  openFn(e.id);
}
