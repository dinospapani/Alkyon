-- Έλεγχοι του sql/2026-12-06-s2-cells.sql (s2-all, 1.14.166).
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if not coalesce(c,false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok   %', msg; end $$;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('test.uid', u, false); end $$;
\set A '''00000000-0000-0000-0000-0000000000ad'''
\set U1 '''00000000-0000-0000-0000-0000000000e1'''
reset role;
insert into auth.users values (:A), (:U1) on conflict do nothing;
insert into public.records (user_id, kind, id, data, deleted) values
  (:U1, 'bites', 's2a', '{"species":"Σαργός","lat":34.712345,"lon":33.01,"notes":"μυστικό","photo":"x.jpg","pbaro":{"pts":[[1,1012],[2,1012],[3,1012],[4,1012],[5,1012],[6,1012],[7,1012],[8,1012],[9,1012],[10,1012],[11,1012],[12,1012]]},"wbaro":{"pts":[[1,1010]]},"_u":1}', false),
  (:U1, 'bites', 's2b', '{"lat":34.7,"lon":33.0,"pbaro":{"pts":[[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10,1],[11,1],[12,1]]},"_u":1}', true);
set role authenticated; select pg_temp.as_user(:U1);
do $$ begin perform public.admin_s2_series(); raise exception 'FAIL: non-admin reads series'; exception when insufficient_privilege then raise notice 'ok   a non-admin cannot read the series (42501)'; end $$;
do $$ begin perform public.admin_s2_publish('[]'); raise exception 'FAIL: non-admin publishes'; exception when insufficient_privilege then raise notice 'ok   a non-admin cannot publish (42501)'; end $$;
do $$ begin insert into public.s2_cells(cell,n,users,amp,pk) values ('34|33',9,9,1,10); raise exception 'FAIL: direct insert'; exception when insufficient_privilege then raise notice 'ok   nobody writes s2_cells directly'; end $$;
reset role; set role authenticated; select pg_temp.as_user(:A);
select pg_temp.ok((select count(*) from jsonb_array_elements(public.admin_s2_series()) x where x->>'lat' = '34.71') = 1, 'admin: only series with ≥ 12 points, deleted catches excluded');
select pg_temp.ok((select bool_and(x ?& array['u','src','lat','lon','pts'] and not (x ? 'notes') and not (x ? 'species') and not (x ? 'photo') and length(x->>'u') = 6) from jsonb_array_elements(public.admin_s2_series()) x), 'series: only hash, source, rounded position, points');
select pg_temp.ok(public.admin_s2_publish('[{"cell":"34|33","n":9,"users":3,"amp":0.7,"pk":9.6,"base":0.64},{"cell":"35|33","n":9,"users":2,"amp":0.7,"pk":9.6},{"cell":"36|33","n":5,"users":4,"amp":0.7,"pk":9.6}]') = 1, 'publish keeps only cells with ≥ 3 testers and ≥ 6 measurements');
reset role; set role anon;
select pg_temp.ok((select count(*) from public.s2_cells) = 1 and (select pk from public.s2_cells where cell = '34|33') between 9.5 and 9.7, 'anyone (even without an account) reads s2_cells');
reset role;
