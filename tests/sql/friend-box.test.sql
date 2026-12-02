-- B8: κοινό κουτί τεχνητών. Ο φίλος βλέπει ΜΟΝΟ τα τεχνητά και ΜΟΝΟ τα πεδία της λίστας, μόνο αν ο ιδιοκτήτης το άνοιξε γι’ αυτόν.
\set ON_ERROR_STOP 1
create or replace function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if not coalesce(c,false) then raise exception 'FAIL: %', msg; end if; raise notice 'ok   %', msg; end $$;
create or replace function pg_temp.as_user(u text) returns void language plpgsql as $$ begin perform set_config('test.uid', u, false); end $$;
\set P '''00000000-0000-0000-0000-0000000008a1'''
\set Q '''00000000-0000-0000-0000-0000000008b2'''
\set R '''00000000-0000-0000-0000-0000000008c3'''
reset role;
-- όπως στην παραγωγή (friends.sql): ο owner αλλάζει μόνο τις δικές του γραμμές
drop policy if exists fr_upd on public.friends;
create policy fr_upd on public.friends for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
insert into auth.users values (:P), (:Q), (:R) on conflict do nothing;
insert into public.friends (owner, viewer, share) values (:P, :Q, true), (:Q, :P, true) on conflict do nothing;
set role authenticated; select pg_temp.as_user(:P);
insert into public.records (kind, id, data) values
  ('tackle', 'L1', '{"type":"lure","name":"DTD Silicone Gavun 3.0","brand":"DTD","kind":"egi","color":"ροζ","cloth":"pink","foil":"gold","sizeEgi":3,"w":[15],"qty":4,"lost":2,"notes":"μυστικό","photo":"L1.jpg","img":"dtd/x.webp","ts":1,"_u":1}'),
  ('tackle', 'L2', '{"type":"lure","name":"Ιδιωτικό","priv":true,"_u":1}'),
  ('tackle', 'R1', '{"type":"reel","name":"Shimano Stradic","svc":"2026-10-01","_u":1}'),
  ('bites', 'B1', '{"species":"Καλαμάρι","date":"2026-11-20","_u":1}');
select pg_temp.as_user(:Q);
select pg_temp.ok((select friend_box(:P)::text = '[]'), 'box closed by default: friend sees nothing');
select pg_temp.as_user(:P);
update public.friends set box = true where owner = :P and viewer = :Q;
select pg_temp.as_user(:Q);
select pg_temp.ok((select json_array_length(friend_box(:P)) = 1), 'friend sees exactly one item: the visible lure');
select pg_temp.ok((select (friend_box(:P) -> 0 ->> 'name') = 'DTD Silicone Gavun 3.0' and (friend_box(:P) -> 0 ->> 'cloth') = 'pink' and (friend_box(:P) -> 0 -> 'w' ->> 0)::numeric = 15), 'name, colours and weights are shown');
select pg_temp.ok((select not (friend_box(:P)::jsonb -> 0 ?| array['qty','lost','notes','photo','img','ts','type','svc','priv','_u'])), 'never quantities, losses, notes, photos or other fields');
select pg_temp.as_user(:R);
select pg_temp.ok((select friend_box(:P)::text = '[]'), 'a stranger sees nothing');
select pg_temp.as_user(:P);
select pg_temp.ok((select friend_box(:Q)::text = '[]'), 'not mutual: the owner does not see the friend''s box unless the friend opens it');
select pg_temp.as_user(:Q);
do $$ begin update public.friends set box = true where owner = '00000000-0000-0000-0000-0000000008a1'; if found then raise exception 'FAIL: a viewer can open someone else''s box'; end if; raise notice 'ok   a viewer cannot open the owner''s box'; end $$;
reset role;
