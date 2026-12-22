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
