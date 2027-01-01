-- m-wave-send: αναφορές κύματος. Τρέχει πάνω στο 2027-01-01-wave-reports.sql, σε προσωρινή βάση.
\set ON_ERROR_STOP 1
create schema if not exists wt; grant usage on schema wt to anon, authenticated;
create or replace function wt.ok(c boolean, m text) returns void language plpgsql as $$ begin if c then raise notice 'ok   %', m; else raise exception 'FAIL: %', m; end if; end $$;
create or replace function wt.rep(code text, x jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('v',1,'id',code,'pic',2,'ht',1,'at',to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24'),'ans',to_char(now() at time zone 'utc','YYYY-MM-DD"T"HH24'),'area',jsonb_build_array(34.7,32.4),'open',0.9,'sw',0.5,'per',6,'wind',12,'dir',jsonb_build_array(5,5,null),'age',3,'seen',1,'from','trip','fac',1,'ver','1.14.398','alg','w2a','here',1,'res','same') || x $$;
create or replace function wt.denied(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when insufficient_privilege then return true; end $$;
insert into public.app_admins (user_id) values ('00000000-0000-0000-0000-0000000000ad') on conflict do nothing;

set role anon;
select wt.ok(wt.denied('select public.wave_report_add(''{}'')') and wt.denied('select public.wave_report_delete(''x'')'), 'before the opening script nobody outside can call anything');
reset role;
select wt.ok(public.wave_report_add(wt.rep('AAAA-BBBB-CCCC-0001')) = '{"ok":false,"why":"closed"}', 'starts closed: nothing is accepted');
select wt.ok((select count(*) from public.wave_reports) = 0, 'closed: no row written');
\ir ../../sql/2027-01-01-wave-reports-open.sql

set role anon;
select wt.ok(public.wave_report_add(wt.rep('AAAA-BBBB-CCCC-0001')) = '{"ok":true}', 'anon can add');
select wt.ok(public.wave_report_add(wt.rep('aaaa bbbb cccc OOOI')) = '{"ok":true}', 'same code typed by a person (lower case, spaces, O/I) is the same report');
select wt.ok(wt.denied('select * from public.wave_reports'), 'anon cannot read reports');
select wt.ok(wt.denied('select * from public.wave_gone') and wt.denied('select * from public.wave_cnt') and wt.denied('select * from public.wave_cfg'), 'anon cannot read the helper tables');
select wt.ok(wt.denied('insert into public.wave_reports(h) values (repeat(''a'',64))') and wt.denied('delete from public.wave_reports') and wt.denied('update public.wave_cfg set open=true'), 'anon cannot write directly');
select wt.ok(wt.denied('select public.wave_reports_clean()') and wt.denied('select public.wave_tick(''add'',1)') and wt.denied('select public.wave_hash(''x'')'), 'anon cannot call the inner functions');
reset role;
select wt.ok((select count(*) from public.wave_reports) = 1, 'repeat = one row');
select wt.ok((select h = encode(sha256('AAAABBBBCCCC0001'), 'hex') and got = date_trunc('hour', got) from public.wave_reports), 'only the SHA-256 is stored, arrival to the hour');
select wt.ok(not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name in ('wave_reports','wave_gone') and column_name ~ 'user|uid|ip|ua|dev|mail|code'), 'no account, device, address or code column');

set role authenticated; set test.uid = '00000000-0000-0000-0000-00000000000a';
select wt.ok((select count(*) from public.wave_reports) = 0, 'a signed-in user sees no report');
select wt.ok(wt.denied('delete from public.wave_reports') and wt.denied('update public.wave_reports set ht=0'), 'a signed-in user cannot change reports');
set test.uid = '00000000-0000-0000-0000-0000000000ad';
select wt.ok((select count(*) from public.wave_reports) = 1, 'the administrator reads them');
select wt.ok(wt.denied('delete from public.wave_reports'), 'not even the administrator deletes without the code');
reset role; reset test.uid;

set role anon;
select wt.ok(public.wave_report_add(wt.rep('BAD0-0000-0000-0001', x)) = '{"ok":false,"why":"bad"}', 'rejected: ' || x::text) from (values
  ('{"lat":34.712}'::jsonb), ('{"uid":"u"}'), ('{"ua":"iPhone"}'), ('{"ht":4}'), ('{"pic":9}'), ('{"pic":"x"}'), ('{"from":"web"}'), ('{"v":2}'), ('{"area":[34.7]}'), ('{"area":"34"}'), ('{"area":[134,32]}'), ('{"dir":[9,0,0]}'), ('{"at":"2020-01-01T00"}'), ('{"at":"2027-13-45T00"}'), ('{"ans":null}'), ('{"open":null}'), ('{"open":1e40}'), ('{"ver":"<b>"}'), ('{"alg":"a b"}'), ('{"res":"x"}'), ('{"id":"SHORT"}'), ('{"id":null}'), ('{"seen":null}'), ('{"seen":2}'), ('{"dir":null}'), ('{"area":null}'), ('{"dir":"5"}'), (jsonb_build_object('ans', to_char((now() - interval '2 hours') at time zone 'utc','YYYY-MM-DD"T"HH24'))), (jsonb_build_object('at', to_char((now() - interval '7 days') at time zone 'utc','YYYY-MM-DD"T"HH24')))) t(x);
select wt.ok(public.wave_report_add(wt.rep('BAD0-0000-0000-0001') - 'dir') = '{"ok":false,"why":"bad"}' and public.wave_report_add(wt.rep('BAD0-0000-0000-0001') - 'seen') = '{"ok":false,"why":"bad"}', 'rejected: missing fields');
select wt.ok(public.wave_report_add(null) = '{"ok":false,"why":"bad"}' and public.wave_report_add('[]') = '{"ok":false,"why":"bad"}' and public.wave_report_add(wt.rep('BAD0-0000-0000-0001', jsonb_build_object('ver', repeat('1', 5000)))) = '{"ok":false,"why":"bad"}', 'rejected: null, array, huge');
select wt.ok(public.wave_report_add(wt.rep('AREA-0000-0000-0001', '{"area":[34.7891,-5.4321]}')) = '{"ok":true}', 'finer position accepted only after coarsening');
reset role;
select wt.ok((select count(*) from public.wave_reports) = 2 and exists (select 1 from public.wave_reports where lat = 34.7 and lon = -5.5), 'the server keeps 0.1 degree at most');
select wt.ok((select n from public.wave_cnt where k = 'add') = 2, 'rejected reports do not use up the day');

set role anon;
select wt.ok(public.wave_report_delete('aaaa-bbbb-cccc-0001') = '{"ok":true}', 'delete by code');
select wt.ok(public.wave_report_delete('AAAA-BBBB-CCCC-0001') = '{"ok":true}', 'delete again: same answer');
select wt.ok(public.wave_report_add(wt.rep('AAAA-BBBB-CCCC-0001')) = '{"ok":false,"why":"gone"}', 'a late retry after the deletion does not come back');
select wt.ok(public.wave_report_delete('1ATE-0000-0000-0001') = '{"ok":true}', 'unknown code: same answer as a known one');
select wt.ok(public.wave_report_add(wt.rep('1ATE-0000-0000-0001')) = '{"ok":false,"why":"gone"}', 'deletion that arrives before the report wins');
select wt.ok(public.wave_report_delete('x') = '{"ok":false,"why":"bad"}' and public.wave_report_delete(null) = '{"ok":false,"why":"bad"}', 'bad code');
reset role;
select wt.ok(not exists (select 1 from public.wave_reports where h = public.wave_hash('AAAABBBBCCCC0001')), 'the row is gone');

-- όρια ημέρας
update public.wave_cnt set n = 500 where k = 'add'; update public.wave_cnt set n = 2000 where k = 'gone';
set role anon;
select wt.ok(public.wave_report_add(wt.rep('F000-0000-0000-0001')) = '{"ok":false,"why":"later"}', 'day full: refused');
select wt.ok(public.wave_report_delete('F000-0000-0000-0002') = '{"ok":false,"why":"later"}', 'unknown codes have a daily limit');
select wt.ok(public.wave_report_delete('AREA-0000-0000-0001') = '{"ok":true}', 'an existing report is deleted even then');
reset role;
select wt.ok((select count(*) from public.wave_reports) = 0 and (select n from public.wave_cnt where k = 'add') = 500, 'refused report left no row, counter did not pass the limit');
delete from public.wave_cnt;

-- έως 24 μήνες
select public.wave_report_add(wt.rep('0ED0-0000-0000-0001')), public.wave_report_add(wt.rep('0ED0-0000-0000-0002'));
update public.wave_reports set got = now() - interval '726 days' where h = public.wave_hash('0ED0000000000001');
update public.wave_gone set at = now() - interval '8 days';
select wt.ok(public.wave_reports_clean() = 1, 'the cleaner reports one deletion');
select wt.ok((select count(*) from public.wave_reports) = 1 and (select count(*) from public.wave_gone) = 0, 'after 725 days it is deleted, the newer one stays, old deletion marks go');
select wt.ok(now() - interval '725 days' > now() - interval '24 months', '725 days is less than 24 months');
update public.wave_reports set got = now() - interval '726 days';
select public.wave_report_add(wt.rep('0ED0-0000-0000-0003'));
select wt.ok((select count(*) from public.wave_reports) = 1, 'every new report also cleans, even without cron');
update public.wave_cfg set open = false;
set role anon;
select wt.ok(public.wave_report_delete('0ED0-0000-0000-0003') = '{"ok":true}', 'deletion works while sending is closed');
reset role;
select wt.ok((select count(*) from public.wave_reports) = 0, 'and it really deletes');
drop schema wt cascade;
