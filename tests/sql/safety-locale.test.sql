-- Έλεγχοι του sql/2026-12-15-safety-locale.sql. Κάθε αποτυχία σταματά με error.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if not coalesce(c,false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok   %', msg; end $$;
create or replace function pg_temp.bad(q text, msg text) returns void language plpgsql as $$ begin begin execute q; exception when check_violation then raise notice 'ok   %', msg; return; end; raise exception 'FAIL: %', msg; end $$;
insert into public.safety_trips (id, user_id, due_at, lang, tz, em, prof) values ('loc1', '00000000-0000-0000-0000-00000000000a', now(), 'en', 'America/New_York', '911', 'shore');
select pg_temp.ok((select lang = 'en' and em = '911' and prof = 'shore' and alert2_at is null from public.safety_trips where id = 'loc1'), 'safety-locale: new columns store language, emergency number and trip type');
insert into public.safety_trips (id, user_id, due_at) values ('loc2', '00000000-0000-0000-0000-00000000000a', now());
select pg_temp.ok((select lang is null and em is null from public.safety_trips where id = 'loc2'), 'safety-locale: an old app (without the columns) still works');
select pg_temp.bad($q$insert into public.safety_trips (id, user_id, due_at, em) values ('loc3', '00000000-0000-0000-0000-00000000000a', now(), '112; drop')$q$, 'safety-locale: only a dialable number is accepted');
select pg_temp.bad($q$insert into public.safety_trips (id, user_id, due_at, lang) values ('loc4', '00000000-0000-0000-0000-00000000000a', now(), 'xx')$q$, 'safety-locale: only el/en');
delete from public.safety_trips where id in ('loc1', 'loc2');
