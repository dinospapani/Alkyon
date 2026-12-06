-- Έλεγχοι του sql/2026-12-06-admin-conditions.sql (admin-conditions, 1.14.155): μόνο διαχειριστές, μόνο ανάγνωση, μόνο πεδία συνθηκών.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if not coalesce(c,false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok   %', msg; end $$;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('test.uid', u, false); end $$;
\set A '''00000000-0000-0000-0000-0000000000ad'''
\set U1 '''00000000-0000-0000-0000-0000000000e1'''
\set U2 '''00000000-0000-0000-0000-0000000000e2'''
reset role;
insert into auth.users values (:A), (:U1), (:U2) on conflict do nothing;
insert into public.records (user_id, kind, id, data, deleted) values
  (:U1, 'bites', 'ac1', '{"species":"Σαργός","date":"2026-12-01","time":"07:10","tz":120,"lat":34.712345,"lon":32.401234,"place":"Μυστικό σημείο","notes":"σημείωση","photo":"x.jpg","tk":["L1"],"trip":"t1","pdyn":{"v":1,"model":{"form":"fallPeak"}},"ptm":{"v":"slow","src":"phone"},"pbaro":{"pts":[[1,1012]]},"_u":1}', false),
  (:U1, 'bites', 'ac2', '{"species":"Λυθρίνι","date":"2026-12-02","time":"08:00","_u":1}', true),
  (:U2, 'bites', 'ac3', '{"species":"Σφυρίδα","date":"2026-11-20","time":"06:00","lat":35.1,"lon":33.3,"miss":true,"cdyn":{"v":1},"_u":1}', false),
  (:U1, 'trips', 'tr1', '{"sid":"t1","date":"2026-12-01","startMs":1,"endMs":2,"fish0":"none","track":[[34.7,32.4]],"notes":"x","tkLoss":[{"t":1},{"t":2}],"hc":{"v":1,"h":[]},"_u":1}', false);
set role authenticated; select pg_temp.as_user(:U1);
do $$ begin perform public.admin_conditions(); raise exception 'FAIL: non-admin can read'; exception when insufficient_privilege then raise notice 'ok   a non-admin user cannot read (42501)'; end $$;
reset role; set role anon;
do $$ begin perform public.admin_conditions(); raise exception 'FAIL: anon can call'; exception when insufficient_privilege then raise notice 'ok   anon cannot call the function'; end $$;
reset role; set role authenticated; select pg_temp.as_user(:A);
select pg_temp.ok((public.admin_conditions()->>'users')::int >= 2 and (select count(distinct b->>'u') from jsonb_array_elements(public.admin_conditions()->'bites') b where b->>'id' like 'ac%') = 2, 'admin sees every tester (both test users)');
select pg_temp.ok((select count(*) from jsonb_array_elements(public.admin_conditions()->'bites') b where b->>'id' like 'ac%') = 2, 'deleted catches are not returned');
select pg_temp.ok((select bool_and(not (b ? 'place') and not (b ? 'notes') and not (b ? 'photo') and not (b ? 'tk') and not (b ? 'user_id')) from jsonb_array_elements(public.admin_conditions()->'bites') b), 'no place names, notes, photos, tackle or user id');
select pg_temp.ok((select b->>'lat' = '34.71' and b->>'lon' = '32.40' and length(b->>'u') = 6 and b->'pdyn'->'model'->>'form' = 'fallPeak' and b->>'pbaro' = 'true' and b->'ptm'->>'src' = 'phone' from jsonb_array_elements(public.admin_conditions()->'bites') b where b->>'id' = 'ac1'), 'position rounded to 0.01°, user = 6-char hash, conditions (pdyn, ptm) kept, measurement series only as a flag');
select pg_temp.ok((select t->>'fish0' = 'none' and (t->>'snag')::int = 2 and not (t ? 'track') and not (t ? 'notes') and t ? 'hc' from jsonb_array_elements(public.admin_conditions()->'trips') t where t->>'id' = 'tr1'), 'trips: hours/answer/hc and tackle-loss count, no track or notes');
select pg_temp.ok((select count(*) from jsonb_array_elements(public.admin_conditions('2026-11-25')->'bites') b where b->>'id' like 'ac%') = 1, 'since date filter');
select pg_temp.ok((select prosecdef and provolatile = 's' from pg_proc where proname = 'admin_conditions'), 'security definer, stable (read-only)');
reset role;
