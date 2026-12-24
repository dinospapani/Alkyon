-- m-vf-archive: ο ρόλος vf_reader διαβάζει ΜΟΝΟ τους 6 πίνακες vf_* και δεν γράφει πουθενά. Τυπώνει «ok …» ή «FAIL …».
-- Τρέχει μετά τα sql/2026-12-20-wave-verif.sql, …-p2.sql, sql/2026-12-21-wave-grid.sql και sql/2026-12-24-vf-reader.sql.
select case when (select count(*) from pg_authid where rolname = 'vf_reader' and rolcanlogin and not rolinherit and not rolsuper and not rolcreaterole and not rolcreatedb
    and not rolbypassrls and not rolreplication and rolconnlimit = 2 and rolpassword is null) = 1
  then 'ok   vf_reader: login, no inherit, no special attributes, 2 connections, no password until Dinos sets one' else 'FAIL: vf_reader attributes' end;
select case when (select count(*) from pg_auth_members m join pg_roles r on r.oid = m.member where r.rolname = 'vf_reader') = 0
  then 'ok   vf_reader is a member of no other role' else 'FAIL: vf_reader memberships' end;
select case when (select array_agg(table_name::text order by table_name) from information_schema.role_table_grants where grantee = 'vf_reader' and privilege_type = 'SELECT')
    = array['vf_fc', 'vf_models', 'vf_obs', 'vf_points', 'vf_runs', 'vf_stations']
  and (select count(*) from information_schema.role_table_grants where grantee = 'vf_reader' and privilege_type <> 'SELECT') = 0
  then 'ok   vf_reader has SELECT on the six vf_* tables and nothing else' else 'FAIL: vf_reader grants' end;
select case when (select count(*) from pg_policies where policyname = 'vf_reader_read' and cmd = 'SELECT' and roles = '{vf_reader}') = 6
  then 'ok   six read-only policies, for vf_reader alone' else 'FAIL: vf_reader policies' end;
-- δεδομένα με ό,τι δύσκολο υπάρχει: NULL, κενό κείμενο, το κείμενο \N, εισαγωγικά, κόμμα, αλλαγή γραμμής, ελληνικά
insert into public.vf_stations (code, src, loc, name, lat, lon) values ('ZZT1', 'DoM', 1, 'Δοκιμή, "σταθμός"', 34.7, 33.0) on conflict do nothing;
insert into public.vf_obs (station, t, src, sensor, rtype, ws, wd, wg, raw, retrieved_utc, loc) values
  ('ZZT1', date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '5 days' + interval '1 hour', 'DoM', '', 'DoM', null, 90, null, E'γραμμή 1\nγραμμή "2", με κόμμα', now(), 1),
  ('ZZT1', date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '5 days' + interval '2 hours', 'DoM', 'S 2', 'DoM', 0, null, 15, '\N', now(), 1),
  ('ZZT1', date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '5 days' + interval '3 hours', 'DoM', '', 'DoM', 125, 360, 180, '', now(), 1),
  ('ZZT1', date_trunc('day', now() at time zone 'UTC') at time zone 'UTC' - interval '40 days', 'DoM', '', 'DoM', 77, 10, null, 'παλιά μέτρηση, έξω από τις 30 μέρες', now(), 1)
  on conflict do nothing;
set role vf_reader;
select case when (select count(*) from public.vf_fc) >= 0 and (select count(*) from public.vf_runs) > 0 and (select count(*) from public.vf_obs) >= 4
    and (select count(*) from public.vf_points) > 0 and (select count(*) from public.vf_models) > 0 and (select count(*) from public.vf_stations) > 0
  then 'ok   vf_reader reads all six tables through its policies' else 'FAIL: vf_reader cannot read' end;
do $$ declare q text; begin
  foreach q in array array['select 1 from public.records limit 1', 'select 1 from auth.users limit 1', 'select 1 from storage.objects limit 1', 'select 1 from public.safety_trips limit 1',
      'insert into public.vf_obs (station, t, src) values (''X'', now(), ''DoM'')', 'update public.vf_obs set ws = 1', 'delete from public.vf_fc', 'truncate public.vf_runs',
      'select public.vf_store_obs(''{}''::jsonb)', 'select public.vf_db_mb()', 'create table public.vf_x (a int)'] loop
    begin execute q; raise notice 'FAIL: vf_reader was allowed: %', q;
    exception when insufficient_privilege then raise notice 'ok   vf_reader is refused: %', left(q, 44); end;
  end loop;
end $$;
reset role;
