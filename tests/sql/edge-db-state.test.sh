#!/bin/bash
# m-deploy-gate P1: το tools/edge-db-state.sql πάνω στη βάση του run.sh. Σταθερό με ίδια βάση ή νέα δεδομένα, αλλάζει με ΚΑΘΕ αλλαγή δομής ή δικαιώματος.
# Χρήση (από το run.sh): edge-db-state.test.sh "<εντολή psql>" <ρίζα repo>
set -euo pipefail
P="$1"; F="$2/tools/edge-db-state.sql"
st() { $P -t -A -f "$F" | grep -oE '^db-[0-9]{12}-[0-9a-f]{24}' | cut -d- -f3; }
q() { $P -c "$1" >/dev/null; }
q "create table public.zz (id int primary key, a text, b int default 1); create function public.zzf(p int) returns int language sql as 'select 1'; create schema if not exists supabase_migrations; create table if not exists supabase_migrations.schema_migrations (version text primary key)"
a=$(st); q "insert into public.zz values (1, 'x', 2)"; [ -n "$a" ] && [ "$a" = "$(st)" ] && echo "ok   edge-db-state: same database, same code; rows do not change it" || { echo "FAIL: edge-db-state not stable"; exit 1; }
[ "$a" = "$(PGOPTIONS='-c search_path=public' st)" ] && echo "ok   edge-db-state: independent of search_path" || { echo "FAIL: edge-db-state depends on search_path"; exit 1; }
n=0
while IFS= read -r s; do [ -n "$s" ] || continue; q "$s"; b=$(st); if [ "$s" = 'create role zz_owner' ]; then a=$b; continue; fi; [ -n "$b" ] && [ "$a" != "$b" ] || { echo "FAIL: edge-db-state misses: $s"; exit 1; }; a=$b; n=$((n+1)); done <<'Q'
alter table public.zz add column c int
alter table public.zz alter column b set default 2
alter table public.zz alter column a set not null
alter table public.zz alter column b type bigint
alter table public.zz add constraint zzk check (b > 0) not valid
alter table public.zz validate constraint zzk
create unique index zzu on public.zz (a)
create function public.zzt() returns trigger language plpgsql as 'begin return new; end'
create trigger zztr before insert on public.zz for each row execute function public.zzt()
alter table public.zz disable trigger zztr
grant select on public.zz to anon
revoke select on public.zz from anon
grant insert (a) on public.zz to anon
create policy zzp on public.zz using (true)
alter table public.zz enable row level security
create or replace function public.zzf(p int) returns int language sql as 'select 2'
create or replace function public.zzf(p int default 3) returns int language sql as 'select 2'
revoke execute on function public.zzf(int) from public
grant execute on function public.zzf(int) to service_role
alter function public.zzf(int) security definer
alter function public.zzf(int) set search_path = public
create function public.zzf(p int, q int) returns int language sql as 'select 2'
create view public.zzv as select id from public.zz
create or replace view public.zzv as select id from public.zz where id > 1
insert into supabase_migrations.schema_migrations values ('zz')
create role zz_owner
alter function public.zzf(int) owner to zz_owner
alter table public.zz owner to zz_owner
alter role zz_owner bypassrls
alter role zz_owner set statement_timeout = '1s'
grant zz_owner to service_role
revoke zz_owner from service_role
grant create on schema public to zz_owner
revoke create on schema public from zz_owner
alter default privileges in schema public grant select on tables to zz_owner
alter default privileges in schema public revoke select on tables from zz_owner
Q
echo "ok   edge-db-state: $n of $n schema, rpc, grant, policy and migration changes change the code"
q "drop view public.zzv; drop table public.zz cascade; drop function public.zzf(int), public.zzf(int, int), public.zzt(); drop role zz_owner"
