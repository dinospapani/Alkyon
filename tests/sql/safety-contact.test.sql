-- Έλεγχοι του sql/2026-12-24-safety-contact.sql. Κάθε αποτυχία σταματά με error.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if not coalesce(c,false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok   %', msg; end $$;
grant execute on function pg_temp.ok(boolean, text) to authenticated, service_role;
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000c1'), ('00000000-0000-0000-0000-0000000000c2'), ('00000000-0000-0000-0000-0000000000c3') on conflict do nothing;
delete from public.safety_trips where id like 'sc-%'; delete from public.safety_contacts where user_id::text like '%0000000000c_';
-- αφετηρία όπως στην παραγωγή: γραμμή που υπήρχε πριν από το migration (rev 0), με email
insert into public.safety_contacts (user_id, email, tg_code) values ('00000000-0000-0000-0000-0000000000c1', 'a@x.gr', 'CODEA');
alter table public.safety_contacts disable trigger safety_contacts_guard; insert into public.safety_contacts (user_id, email) values ('00000000-0000-0000-0000-0000000000c3', '  '); alter table public.safety_contacts enable trigger safety_contacts_guard;
set test.uid = '00000000-0000-0000-0000-0000000000c1';
set role authenticated;
-- 1) το συμβάν της 24/12: παλιά εφαρμογή, δεύτερο κινητό, άδεια επαφή, upsert στην έναρξη
insert into public.safety_contacts (email, updated_at, tg_code) values (null, now(), 'CODEB') on conflict (user_id) do update set email = excluded.email, updated_at = excluded.updated_at, tg_code = excluded.tg_code;
select pg_temp.ok((select email = 'a@x.gr' and tg_code = 'CODEA' and rev = 0 from public.safety_contacts), 'safety-contact: an old-app upsert with an empty email keeps the email and the pending Telegram code');
insert into public.safety_contacts (email, updated_at) values ('', now()) on conflict (user_id) do update set email = excluded.email, updated_at = excluded.updated_at;
insert into public.safety_contacts (email, updated_at) values ('old@x.gr', now()) on conflict (user_id) do update set email = excluded.email, updated_at = excluded.updated_at;
select pg_temp.ok((select email = 'a@x.gr' and rev = 0 from public.safety_contacts), 'safety-contact: neither an empty string nor a stale non-empty email replaces it');
-- 2) η εφαρμογή δεν γράφει μόνη της Telegram chat id ούτε rev
update public.safety_contacts set tg_chat_id = 666, self_chat_id = 667, tg_name = 'x', rev = 99;
select pg_temp.ok((select tg_chat_id is null and self_chat_id is null and tg_name is null and rev = 0 from public.safety_contacts), 'safety-contact: a client cannot set tg_chat_id / self_chat_id / rev');
-- 3) κενό πεδίο συμπληρώνεται από παλιά εφαρμογή μόνο όσο rev = 0
update public.safety_contacts set self_code = 'SOLD';
select pg_temp.ok((select self_code = 'SOLD' and rev = 1 from public.safety_contacts), 'safety-contact: an empty field can be filled directly while rev = 0, and that bumps rev');
-- 4) η νέα εφαρμογή: μόνο τα πεδία που δίνονται, έλεγχος rev
select pg_temp.ok((public.safety_contact_set('{"name":" Maria ","phone":"+35799000000"}', 1) ->> 'ok')::boolean, 'safety-contact: the function writes with the right rev');
select pg_temp.ok((select name = 'Maria' and phone = '+35799000000' and email = 'a@x.gr' and tg_code = 'CODEA' and rev = 2 from public.safety_contacts), 'safety-contact: only the given fields change, trimmed; rev goes up by one');
select pg_temp.ok((select r ->> 'why' = 'rev' and r -> 'contact' ->> 'name' = 'Maria' and not (r -> 'contact' ? 'user_id') from (select public.safety_contact_set('{"name":"Other"}', 1) r) q), 'safety-contact: a stale rev is refused and the current contact comes back');
select pg_temp.ok((select name = 'Maria' and rev = 2 from public.safety_contacts), 'safety-contact: a refused write changes nothing');
select pg_temp.ok((public.safety_contact_set('{"tg_chat_id":"5"}', 2) ->> 'why') = 'bad' and (public.safety_contact_set('{"name":5}', 2) ->> 'why') = 'bad' and (public.safety_contact_set(jsonb_build_object('name', repeat('x', 41)), 2) ->> 'why') = 'bad', 'safety-contact: unknown keys, non-text values and long values are refused');
select pg_temp.ok((public.safety_contact_set('{"name":"Maria"}', 2) ->> 'ok')::boolean, 'safety-contact: saving the same values is accepted');
select pg_temp.ok((select rev = 2 from public.safety_contacts), 'safety-contact: saving the same values does not bump rev');
-- 5) μετά από εγγραφή της νέας εφαρμογής, παλιά εφαρμογή δεν αλλάζει τίποτα (ούτε συμπληρώνει κενό)
select pg_temp.ok((public.safety_contact_set('{"self_code":null}', 2) ->> 'ok')::boolean, 'safety-contact: the function can clear a field');
update public.safety_contacts set self_code = 'SBACK', email = 'old@x.gr', name = 'Old', phone = '1', tg_code = 'CODEB';
select pg_temp.ok((select self_code is null and email = 'a@x.gr' and name = 'Maria' and phone = '+35799000000' and tg_code = 'CODEA' and rev = 3 from public.safety_contacts), 'safety-contact: once rev > 0 a direct client write changes no contact field, and cannot bring back a cleared one');
-- 6) τελευταίο κανάλι με ανοιχτή έξοδο
insert into public.safety_trips (id, due_at, status) values ('sc-t1', now() + interval '1 hour', 'active');
select pg_temp.ok((public.safety_contact_set('{"email":""}', 3) ->> 'why') = 'open_trip', 'safety-contact: the last channel cannot be cleared while a trip is active');
select pg_temp.ok((select email = 'a@x.gr' and rev = 3 from public.safety_contacts), 'safety-contact: and the email is still there');
select pg_temp.ok((public.safety_contact_set('{"email":"b@x.gr"}', 3) ->> 'ok')::boolean, 'safety-contact: changing the email during a trip is allowed');
update public.safety_trips set status = 'alerted' where id = 'sc-t1';
select pg_temp.ok((public.safety_contact_set('{"email":null}', 4) ->> 'why') = 'open_trip', 'safety-contact: nor while a trip is alerted');
-- 6β) DELETE με ανοιχτή έξοδο, rev υποχρεωτικό, closed_other μόνο μαζί με κλείσιμο
do $$ begin begin delete from public.safety_contacts; raise exception 'FAIL: safety-contact: a client deleted its contact during an open trip'; exception when check_violation then raise notice 'ok   safety-contact: a client cannot delete its contact while a trip is open'; end; end $$;
select pg_temp.ok((public.safety_contact_set('{"name":"Zed"}', null) ->> 'why') = 'bad', 'safety-contact: a write without rev is refused');
update public.safety_trips set closed_other = now() where id = 'sc-t1';
select pg_temp.ok((select closed_other is null and status = 'alerted' from public.safety_trips where id = 'sc-t1'), 'safety-contact: closed_other cannot be set on a trip that stays open');
insert into public.safety_trips (id, due_at, status, closed_other) values ('sc-t2', now() + interval '1 hour', 'active', now());
select pg_temp.ok((select closed_other is null from public.safety_trips where id = 'sc-t2'), 'safety-contact: a new open trip cannot arrive already marked closed_other');
insert into public.safety_trips (id, due_at, status, closed_other) values ('sc-t2', now() + interval '1 hour', 'done', now()) on conflict (id) do update set status = excluded.status, closed_other = excluded.closed_other;
insert into public.safety_trips (id, due_at, status) values ('sc-t2', now() + interval '1 hour', 'active') on conflict (id) do update set status = excluded.status;
select pg_temp.ok((select closed_other is not null and status = 'done' from public.safety_trips where id = 'sc-t2'), 'safety-contact: closing from another device by upsert keeps closed_other, and the trip stays closed');
update public.safety_contacts set user_id = '00000000-0000-0000-0000-0000000000c2';
select pg_temp.ok((select count(*) = 1 from public.safety_contacts where user_id = '00000000-0000-0000-0000-0000000000c1'), 'safety-contact: a client cannot move its contact to another account');
select pg_temp.ok((public.safety_contact_set('{"email":"not an email"}', 4) ->> 'why') = 'bad', 'safety-contact: something that is not an email is refused');

-- 7) έξοδος που έκλεισε από άλλη συσκευή δεν ξανανοίγει από upsert· η «Αναίρεση» (done → active χωρίς closed_other) δουλεύει
update public.safety_trips set status = 'done' where id = 'sc-t1';
insert into public.safety_trips (id, due_at, status) values ('sc-t1', now() + interval '1 hour', 'active') on conflict (id) do update set status = excluded.status, due_at = excluded.due_at;
select pg_temp.ok((select status = 'active' from public.safety_trips where id = 'sc-t1'), 'safety-contact: done -> active still works without closed_other (undo from the watch)');
update public.safety_trips set status = 'done', closed_other = now() where id = 'sc-t1';
insert into public.safety_trips (id, due_at, status) values ('sc-t1', now() + interval '2 hours', 'active') on conflict (id) do update set status = excluded.status, due_at = excluded.due_at;
update public.safety_trips set closed_other = null, status = 'active' where id = 'sc-t1';
select pg_temp.ok((select status = 'done' and closed_other is not null from public.safety_trips where id = 'sc-t1'), 'safety-contact: a trip closed from another device is not reopened by the first device');
select pg_temp.ok((public.safety_contact_set('{"email":null}', 4) ->> 'ok')::boolean, 'safety-contact: with no open trip the email can be cleared');
select pg_temp.ok((select email is null and rev = 5 from public.safety_contacts), 'safety-contact: the cleared email is gone and rev went up');
do $$ begin begin perform 1 from public.safety_quiet; raise exception 'FAIL: safety-contact: a client can read safety_quiet'; exception when insufficient_privilege then raise notice 'ok   safety-contact: a client cannot read safety_quiet'; end; end $$;
-- 8) άλλος λογαριασμός: πρώτη εγγραφή από τη συνάρτηση και από παλιά εφαρμογή· κανείς δεν βλέπει ξένη επαφή
set test.uid = '00000000-0000-0000-0000-0000000000c2';
select pg_temp.ok((select count(*) = 0 from public.safety_contacts), 'safety-contact: another account sees no contact');
select pg_temp.ok((select (r ->> 'ok')::boolean and r -> 'contact' ->> 'email' = 'n@x.gr' and (r -> 'contact' ->> 'rev')::int = 1 from (select public.safety_contact_set('{"email":"n@x.gr","name":"Nikos"}', 0) r) q), 'safety-contact: first write through the function creates the row');
set test.uid = '00000000-0000-0000-0000-0000000000c3';
insert into public.safety_contacts (email, updated_at, tg_code, tg_chat_id, rev) values ('first@x.gr', now(), 'CODEC', 5, 7) on conflict (user_id) do update set email = excluded.email, tg_code = excluded.tg_code;
select pg_temp.ok((select email = 'first@x.gr' and tg_code = 'CODEC' and tg_chat_id is null and rev = 1 from public.safety_contacts), 'safety-contact: an old app fills a legacy row whose email was stored as blanks, without chat id');
delete from public.safety_contacts;
select pg_temp.ok((select count(*) = 0 from public.safety_contacts), 'safety-contact: with no open trip a client can delete its own contact (account deletion)');
reset role;
set test.uid = '';
do $$ begin begin perform public.safety_contact_set('{"name":"x"}', 0); raise exception 'FAIL: safety-contact: the function works without a signed-in user'; exception when invalid_authorization_specification then raise notice 'ok   safety-contact: the function needs a signed-in user'; end; end $$;
-- 9) ο server (bot Telegram) περνά, και η σύνδεση ανεβάζει το rev
set role service_role;
update public.safety_contacts set tg_chat_id = 42, tg_name = 'Maria T' where user_id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.ok((select tg_chat_id = 42 and tg_name = 'Maria T' and rev = 6 from public.safety_contacts where user_id = '00000000-0000-0000-0000-0000000000c1'), 'safety-contact: the server links Telegram and rev goes up');
update public.safety_trips set status = 'active' where id = 'sc-t1';
select pg_temp.ok((select status = 'active' from public.safety_trips where id = 'sc-t1'), 'safety-contact: the server can still change a trip closed from another device');
insert into public.safety_quiet (user_id, note) values ('00000000-0000-0000-0000-0000000000c2', 'test');
select pg_temp.ok((select count(*) = 1 from public.safety_quiet), 'safety-contact: the server reads and writes safety_quiet');
reset role;
delete from public.safety_quiet; delete from public.safety_trips where id like 'sc-%'; delete from public.safety_contacts where user_id::text like '%0000000000c_';
