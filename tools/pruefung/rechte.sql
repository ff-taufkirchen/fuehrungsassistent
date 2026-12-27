-- Prüft nach dem Einspielen die wichtigsten Rechte. Jede verletzte Erwartung bricht mit einem Fehler ab.
\set ON_ERROR_STOP 1
select set_config('test.uid', '00000000-0000-0000-0000-000000000001', false);
create temp table t as select public.lk_create_unit('Test', 'Tablet 1') as j;
grant select on t to authenticated;
do $$ declare u text := (select j->>'id' from t); begin
  insert into public.lk_items (unit, room, id, kind, data, u) values (u, u || ':x', 'k:1', 'force', '{}', 1), (u, u || ':fe2', 'a1', 'fe2', '{}', 1);
end $$;
-- Mitglied: Alarm reservieren (js/fe2.js) klappt genau einmal
set role authenticated;
do $$ declare n int; begin
  update public.lk_items set kind = 'fe2c' where id = 'a1' and kind = 'fe2'; get diagnostics n = row_count; assert n = 1, 'reservieren';
  update public.lk_items set kind = 'fe2c' where id = 'a1' and kind = 'fe2'; get diagnostics n = row_count; assert n = 0, 'doppelt reserviert';
end $$;
-- Feuerwehrpläne: Führungskraft mit Personenkonto legt an, Tablet mit Gerätekonto liest nur
reset role;
do $$ declare u text := (select j->>'id' from t); begin
  insert into public.lk_accounts (login, unit, name, proof, blob, role, kind) values ('zf', u, 'ZF', 'x', '{}', 'lead', 'person'), ('hlf', u, 'HLF', 'x', '{}', 'lead', 'device');
  insert into public.lk_members (unit, uid, name, role, status, acc) values (u, '00000000-0000-0000-0000-000000000003', 'ZF', 'lead', 'ok', 'zf'), (u, '00000000-0000-0000-0000-000000000004', 'HLF', 'lead', 'ok', 'hlf');
end $$;
set role authenticated;
select set_config('test.uid', '00000000-0000-0000-0000-000000000003', false);
insert into public.lk_plans (unit, id, meta, size, u) select j->>'id', 'p1', '{}', 1, 1 from t;
select set_config('test.uid', '00000000-0000-0000-0000-000000000004', false);
do $$ declare n int; begin
  assert (select count(*) from public.lk_plans) = 1, 'Tablet sieht den Plan nicht';
  begin insert into public.lk_plans (unit, id, meta, size, u) select j->>'id', 'p2', '{}', 1, 1 from t; raise exception 'ERLAUBT'; exception when insufficient_privilege then null; end;
  update public.lk_plans set u = 2; get diagnostics n = row_count; assert n = 0, 'Tablet ändert Pläne';
end $$;
-- Gemeinsame Doku: Tablet schreibt und liest, löscht aber keine ganzen Einsätze; Gelöschtes kommt nicht zurück; Gäste sehen nichts
do $$ declare n int; begin
  insert into public.lk_doku (unit, doc, id, data, u) select j->>'id', 'd1', x, '{}', 1 from t, unnest(array['head', 'l:1']) x;
  update public.lk_doku set u = 2; get diagnostics n = row_count; assert n = 2, 'Tablet ändert die Doku nicht';
  begin update public.lk_doku set deleted = true where id = 'head'; raise exception 'ERLAUBT'; exception when insufficient_privilege then null; end;
  delete from public.lk_doku; get diagnostics n = row_count; assert n = 0, 'Tablet löscht die Doku';
  perform public.lk_doku_space((select j->>'id' from t));
end $$;
reset role;
insert into public.lk_members (unit, uid, name, role, status) select j->>'id', '00000000-0000-0000-0000-000000000008', 'Gast', 'guest', 'ok' from t;
set role authenticated;
select set_config('test.uid', '00000000-0000-0000-0000-000000000008', false);
do $$ begin
  assert (select count(*) from public.lk_doku) = 0, 'Gast sieht die Doku';
  begin insert into public.lk_doku (unit, doc, id, data, u) select j->>'id', 'd2', 'head', '{}', 1 from t; raise exception 'ERLAUBT'; exception when insufficient_privilege then null; end;
  begin perform public.lk_doku_space((select j->>'id' from t)); raise exception 'ERLAUBT'; exception when others then assert sqlerrm <> 'ERLAUBT', 'Gast fragt Speicher ab'; end;
end $$;
select set_config('test.uid', '00000000-0000-0000-0000-000000000003', false);
do $$ declare n int; begin
  update public.lk_doku set deleted = true where id = 'head'; get diagnostics n = row_count; assert n = 1, 'Personenkonto löscht nicht';
  delete from public.lk_doku where id <> 'head'; get diagnostics n = row_count; assert n = 1, 'Teile bleiben liegen';
  begin
    insert into public.lk_doku (unit, doc, id, data, u) select j->>'id', 'd1', 'head', '{}', 9 from t on conflict (unit, doc, id) do update set deleted = false, u = 9;
    raise exception 'ERLAUBT'; exception when insufficient_privilege then null; end;
end $$;
-- Admin entfernt eigene alte Anmeldungen, aber keine Geräte eines anderen Admins
reset role;
do $$ declare u text := (select j->>'id' from t); begin
  insert into public.lk_accounts (login, unit, name, proof, blob, role, kind) values ('a1', u, 'A1', 'x', '{}', 'admin', 'person'), ('a2', u, 'A2', 'x', '{}', 'admin', 'person');
  insert into public.lk_members (unit, uid, name, role, status, acc) values (u, '00000000-0000-0000-0000-000000000005', 'neu', 'admin', 'ok', 'a1'), (u, '00000000-0000-0000-0000-000000000006', 'alt', 'admin', 'ok', 'a1'), (u, '00000000-0000-0000-0000-000000000007', 'fremd', 'admin', 'ok', 'a2');
end $$;
set role authenticated;
select set_config('test.uid', '00000000-0000-0000-0000-000000000005', false);
do $$ declare u text := (select j->>'id' from t); begin
  perform public.lk_remove_member(u, '00000000-0000-0000-0000-000000000006');
  assert not exists (select 1 from public.lk_members where uid = '00000000-0000-0000-0000-000000000006'), 'eigene alte Anmeldung bleibt';
  begin perform public.lk_remove_member(u, '00000000-0000-0000-0000-000000000007'); raise exception 'ERLAUBT'; exception when others then assert sqlerrm <> 'ERLAUBT', 'Admin entfernt anderen Admin'; end;
end $$;
-- Fremdes Gerät: sieht und ändert nichts
select set_config('test.uid', '00000000-0000-0000-0000-000000000002', false);
do $$ declare n int; begin
  assert (select count(*) from public.lk_items) = 0, 'fremdes Gerät sieht Einsatzdaten';
  update public.lk_items set u = 2; get diagnostics n = row_count; assert n = 0, 'fremdes Gerät ändert Einsatzdaten';
  delete from public.lk_items; get diagnostics n = row_count; assert n = 0, 'fremdes Gerät löscht Einsatzdaten';
  begin perform public.lk_create_unit('Fremd', 'x'); raise exception 'ERLAUBT'; exception when others then assert sqlerrm <> 'ERLAUBT', 'fremdes Gerät legt Einheit an'; end;
  begin perform 1 from public.lk_accounts; raise exception 'ERLAUBT'; exception when insufficient_privilege then null; end;
end $$;
reset role;
\echo Rechte in Ordnung
