#!/bin/bash
# Alkyon · έλεγχος των SQL migrations σε τοπικό, προσωρινό Postgres (χωρίς σύνδεση στην παραγωγή).
# Χρήση: bash tests/sql/run.sh   (χρειάζεται initdb/pg_ctl/psql, π.χ. postgresql-16)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$BIN/initdb" ] || BIN="$(dirname "$(command -v initdb)")"
D="$(mktemp -d)"; PORT=$((20000 + RANDOM % 20000))
cleanup(){ "$BIN/pg_ctl" -D "$D/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"; }
trap cleanup EXIT
USR=$(id -un)
if [ "$(id -u)" = "0" ]; then RUN="su postgres -s /bin/bash -c"; chown -R postgres "$D" 2>/dev/null || { useradd -m postgres; chown -R postgres "$D"; }; USR=postgres; else RUN="bash -c"; fi
$RUN "$BIN/initdb -D $D/db -U $USR -A trust >/dev/null"
$RUN "$BIN/pg_ctl -D $D/db -o '-p $PORT -k $D -c listen_addresses=' -l $D/log -w start >/dev/null"
P="$BIN/psql -h $D -p $PORT -U $USR -d postgres -v ON_ERROR_STOP=1 -q"
$P -c "create extension if not exists pgcrypto" >/dev/null
$P -f "$ROOT/tests/sql/supabase-stub.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-18-p0-trust.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-18-p0-trust.sql" >/dev/null   # idempotent: δεύτερη εκτέλεση
$P -t -A -f "$ROOT/tests/sql/p0.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'
# αναίρεση (rollback) και ξανά το migration: και τα δύο πρέπει να τρέχουν καθαρά, και οι έλεγχοι να ξαναπερνούν
$P -f "$ROOT/sql/2026-11-18-p0-trust-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-18-p0-trust-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when (select count(*) from pg_trigger where tgname in ('records_touch','sos_alerts_guard')) = 0 and (select qual !~ 'sos_can_see' from pg_policies where policyname = 'sos_read_active') and (select qual !~ 'priv' from pg_policies where policyname = 'photos_friends_read') and to_regprocedure('public.alkyon_sync_version()') is null then 'ok   rollback restores the pre-migration triggers/policies' else 'FAIL: rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-11-18-p0-trust.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from pg_trigger where tgname in ('records_touch','sos_alerts_guard')) = 2 and (select qual ~ 'sos_can_see' from pg_policies where policyname = 'sos_read_active') and to_regprocedure('public.alkyon_sync_version()') is not null then 'ok   migration re-applies after a rollback' else 'FAIL: re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 26/11/2026: catch_obs: η εφαρμογή να μη σβήνει τα πεδία του server (trigger catch_obs_keep_srv)
$P -f "$ROOT/contrib.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-26-catch-obs-keep-server.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-26-catch-obs-keep-server.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/keep-srv.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'
$P -f "$ROOT/sql/2026-11-26-catch-obs-keep-server-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-26-catch-obs-keep-server-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "update public.catch_obs set cond = '{\"wind\":9}' where ref = 'b:1'; select case when (select count(*) from pg_trigger where tgname = 'catch_obs_keep_srv') = 0 and (select cond = '{\"wind\":9}'::jsonb from public.catch_obs where ref = 'b:1') then 'ok   keep-srv rollback restores the old behaviour (cond replaced whole)' else 'FAIL: keep-srv rollback' end" | tail -1 | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-11-26-catch-obs-keep-server.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from pg_trigger where tgname = 'catch_obs_keep_srv') = 1 then 'ok   keep-srv migration re-applies after a rollback' else 'FAIL: keep-srv re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 27/11/2026: λίστα «Ειδοποίησέ με» του website (public.waitlist)
$P -f "$ROOT/sql/2026-11-27-waitlist.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-27-waitlist.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/waitlist.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q FAIL; }   # 28/11: πριν «grep -q FAIL && exit 1 || true», που με pipefail δεν σταματούσε ποτέ
$P -f "$ROOT/sql/2026-11-27-waitlist-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-27-waitlist-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when to_regclass('public.waitlist') is null then 'ok   waitlist rollback removes the table' else 'FAIL: waitlist rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-11-27-waitlist.sql" >/dev/null
$P -t -A -c "select case when to_regclass('public.waitlist') is not null then 'ok   waitlist migration re-applies after a rollback' else 'FAIL: waitlist re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 28/11/2026: πεδία αποστολής email της λίστας (welcomed_at, mail_tries)
$P -f "$ROOT/sql/2026-11-28-waitlist-mail.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-28-waitlist-mail.sql" >/dev/null   # idempotent
$P -t -A -c "set role anon; do \$\$ begin insert into public.waitlist (email, welcomed_at) values ('m@n.co', now()); raise notice 'FAIL: anon can set welcomed_at'; exception when insufficient_privilege then raise notice 'ok   anon cannot set welcomed_at'; end \$\$; do \$\$ begin insert into public.waitlist (email, mail_tries) values ('m@n.co', 9); raise notice 'FAIL: anon can set mail_tries'; exception when insufficient_privilege then raise notice 'ok   anon cannot set mail_tries'; end \$\$; reset role;" 2>&1 | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | grep -v '^$' | tee /dev/stderr | { ! grep -q FAIL; }   # 28/11: όπως παραπάνω
$P -f "$ROOT/sql/2026-11-28-waitlist-mail-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-28-waitlist-mail-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when not exists (select 1 from information_schema.columns where table_name='waitlist' and column_name in ('welcomed_at','mail_tries')) then 'ok   waitlist-mail rollback removes the columns' else 'FAIL: waitlist-mail rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-11-28-waitlist-mail.sql" >/dev/null
# 1.14.93 · sql/2026-11-20-ml-data.sql: created_at στους records και catch_obs
$P -c "create table if not exists public.catch_obs (id bigserial primary key, user_id uuid not null, ref text not null, kind text, sp text, day date, ms bigint, ms2 bigint, lat numeric, lon numeric, cnt smallint, tech text, prof text, cond jsonb, updated_at timestamptz not null default now(), unique (user_id, ref))" >/dev/null
$P -c "insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000aa'), ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000b2') on conflict do nothing; insert into public.records (user_id, kind, id, data) values ('00000000-0000-0000-0000-0000000000aa','trips','old','{}'::jsonb); insert into public.catch_obs (user_id, ref, kind, ms, day) values ('00000000-0000-0000-0000-0000000000aa','t:old','trip',1,'2026-11-20')" >/dev/null
$P -f "$ROOT/sql/2026-11-20-ml-data.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-20-ml-data.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/ml-data.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'
$P -f "$ROOT/sql/2026-11-20-ml-data-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-20-ml-data-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when (select count(*) from pg_trigger where tgname in ('records_created_at','catch_obs_created_at')) = 0 and not exists (select 1 from information_schema.columns where table_schema='public' and column_name='created_at' and table_name in ('records','catch_obs')) and to_regprocedure('public.alk_created_at()') is null and to_regclass('public.trip_snaps') is null and to_regprocedure('public.alk_trip_snap_cleanup()') is null then 'ok   ml-data rollback removes the column, triggers, functions and the trip_snaps table' else 'FAIL: ml-data rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-11-20-ml-data.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from pg_trigger where tgname in ('records_created_at','catch_obs_created_at','trip_snaps_created_at','records_trip_snap_cleanup')) = 4 and to_regclass('public.trip_snaps') is not null then 'ok   ml-data migration re-applies after a rollback' else 'FAIL: ml-data re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 28/11/2026 stage2: φίλοι B + C, ζωντανή θέση μόνο ενεργή, search_path (sql/2026-11-28-stage2-friends.sql)
$P -c "create table if not exists public.friend_invites (code text primary key, owner uuid not null default auth.uid(), name text, expires_at timestamptz not null default now() + interval '48 hours'); grant all on public.friend_invites to anon, authenticated, service_role;" >/dev/null
$P -f "$ROOT/sql/2026-11-28-stage2-friends-rollback.sql" >/dev/null   # η σημερινή κατάσταση της παραγωγής (πολιτικές και συναρτήσεις όπως διαβάστηκαν 28/11)
$P -f "$ROOT/sql/2026-11-28-stage2-friends.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-28-stage2-friends.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/stage2-friends.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'   # μία αποτυχία σταματά το psql (ON_ERROR_STOP) και, με pipefail, όλο το script
$P -f "$ROOT/sql/2026-11-28-stage2-friends-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-11-28-stage2-friends-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when to_regprocedure('public.friend_view(uuid)') is null and exists (select 1 from pg_policies where policyname = 'records_friends_read') and exists (select 1 from pg_policies where policyname = 'photos_friends_read') and (select qual !~ 'active' from pg_policies where policyname = 'tl_friends') then 'ok   stage2 rollback restores the previous friends policies' else 'FAIL: stage2 rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-11-28-stage2-friends.sql" >/dev/null
$P -t -A -c "select case when to_regprocedure('public.friend_view(uuid)') is not null and not exists (select 1 from pg_policies where policyname in ('records_friends_read','photos_friends_read')) and (select qual ~ 'active' from pg_policies where policyname = 'tl_friends') then 'ok   stage2 migration re-applies after a rollback' else 'FAIL: stage2 re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 19/12/2026 m-fishctx-data: friend_view + είδος εργαλείου ('gt'), ΧΩΡΙΣ θέση (sql/2026-12-19-friends-gear-private.sql· δεν έχει εφαρμοστεί στην παραγωγή)
$P -f "$ROOT/sql/2026-12-19-friends-gear-private.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-19-friends-gear-private.sql" >/dev/null   # idempotent
$P -t -A -c "select case when pg_get_functiondef('public.friend_view(uuid)'::regprocedure) ~ '.gt., case when r.data ->> .gear.' and pg_get_functiondef('public.friend_view(uuid)'::regprocedure) !~ '.(lat|lon|place|notes).' then 'ok   friends-gear: friend_view sends the gear type, never a position' else 'FAIL: friends-gear' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-19-friends-gear-private-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-19-friends-gear-private-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when pg_get_functiondef('public.friend_view(uuid)'::regprocedure) !~ '.gt., case' then 'ok   friends-gear rollback restores the stage2 friend_view' else 'FAIL: friends-gear rollback' end" | tee /dev/stderr | grep -q '^ok'
# 1/12/2026 1.14.115 · «Πρότεινέ το για τη βιβλιοθήκη» (sql/2026-12-01-tackle-suggest.sql)
$P -c "create table if not exists public.app_admins (user_id uuid primary key); create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as \$\$ select exists (select 1 from public.app_admins where user_id = auth.uid()) \$\$; insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000c1'), ('00000000-0000-0000-0000-0000000000c2'), ('00000000-0000-0000-0000-0000000000ad') on conflict do nothing; insert into public.app_admins values ('00000000-0000-0000-0000-0000000000ad') on conflict do nothing; grant execute on function public.is_admin() to authenticated;" >/dev/null
$P -f "$ROOT/sql/2026-12-01-tackle-suggest.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-01-tackle-suggest.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/tackle-suggest.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'
$P -f "$ROOT/sql/2026-12-01-tackle-suggest-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-01-tackle-suggest-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when to_regclass('public.tackle_suggest') is null and to_regprocedure('public.tackle_suggest_before()') is null then 'ok   tackle-suggest rollback removes the table and trigger' else 'FAIL: tackle-suggest rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-01-tackle-suggest.sql" >/dev/null
# 6/12/2026 1.14.155 · admin-conditions: σελίδα Admin «Συνθήκες ψαριών» (sql/2026-12-06-admin-conditions.sql)· is_app_admin όπως στο messages.sql
$P -c "create table if not exists public.app_admins (user_id uuid primary key); create or replace function public.is_app_admin() returns boolean language sql stable security definer set search_path = public as \$\$ select exists (select 1 from public.app_admins a where a.user_id = auth.uid()) \$\$; grant execute on function public.is_app_admin() to authenticated; insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000ad') on conflict do nothing; insert into public.app_admins values ('00000000-0000-0000-0000-0000000000ad') on conflict do nothing;" >/dev/null
$P -f "$ROOT/sql/2026-12-06-admin-conditions.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-06-admin-conditions.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/admin-conditions.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'
$P -f "$ROOT/sql/2026-12-06-admin-conditions-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-06-admin-conditions-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when to_regprocedure('public.admin_conditions(date)') is null then 'ok   admin-conditions rollback removes the function' else 'FAIL: admin-conditions rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-06-admin-conditions.sql" >/dev/null
$P -t -A -c "select case when to_regprocedure('public.admin_conditions(date)') is not null then 'ok   admin-conditions re-applies after a rollback' else 'FAIL: admin-conditions re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 6/12/2026 1.14.166 · s2-all: καθημερινό κύμα από όλους τους testers (sql/2026-12-06-s2-cells.sql)
$P -f "$ROOT/sql/2026-12-06-s2-cells.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-06-s2-cells.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/s2-cells.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //'
$P -f "$ROOT/sql/2026-12-06-s2-cells-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-06-s2-cells-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when to_regclass('public.s2_cells') is null and to_regprocedure('public.admin_s2_series()') is null then 'ok   s2-cells rollback removes table and functions' else 'FAIL: s2-cells rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-06-s2-cells.sql" >/dev/null
# 15/12/2026 (r-sos): safety_trips: γλώσσα / ζώνη / αριθμός έκτακτης ανάγκης / τύπος εξόδου + δεύτερη ειδοποίηση
$P -f "$ROOT/sql/2026-12-15-safety-locale.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-15-safety-locale.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/safety-locale.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q FAIL; }
$P -f "$ROOT/sql/2026-12-15-safety-locale-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-15-safety-locale-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when (select count(*) from information_schema.columns where table_name = 'safety_trips' and column_name in ('lang','tz','em','prof','alert2_at')) = 0 then 'ok   safety-locale rollback removes the columns' else 'FAIL: safety-locale rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-15-safety-locale.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from information_schema.columns where table_name = 'safety_trips' and column_name in ('lang','tz','em','prof','alert2_at')) = 5 then 'ok   safety-locale re-applies after a rollback' else 'FAIL: safety-locale re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 19/12/2026 m-fishctx-grace: safety_trips.grace_min (5–60, null = 15′) — ΔΕΝ έχει εφαρμοστεί στην παραγωγή
$P -f "$ROOT/sql/2026-12-19-safety-grace.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-19-safety-grace.sql" >/dev/null   # idempotent
$P -t -A -c "do \$\$ begin begin insert into public.safety_trips (id, user_id, due_at, grace_min) values ('g-bad', gen_random_uuid(), now(), 90); raise notice 'FAIL: grace_min 90 accepted'; exception when check_violation or not_null_violation or foreign_key_violation then null; end; end \$\$; select case when exists (select 1 from information_schema.columns where table_name = 'safety_trips' and column_name = 'grace_min') then 'ok   safety-grace: optional grace_min column with 5–60 check' else 'FAIL: safety-grace' end" 2>&1 | tee /dev/stderr | { ! grep -q FAIL; }
$P -f "$ROOT/sql/2026-12-19-safety-grace-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-19-safety-grace-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when not exists (select 1 from information_schema.columns where table_name = 'safety_trips' and column_name = 'grace_min') then 'ok   safety-grace rollback removes the column' else 'FAIL: safety-grace rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-19-safety-grace.sql" >/dev/null
# 20/12/2026 m-wave-1b: πίνακες επαλήθευσης προγνώσεων (vf_*) — ΔΕΝ έχει εφαρμοστεί στην παραγωγή
$P -f "$ROOT/sql/2026-12-20-wave-verif.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-20-wave-verif.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/wave-verif.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q FAIL; }
$P -f "$ROOT/sql/2026-12-20-wave-verif-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-20-wave-verif-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when (select count(*) from pg_tables where schemaname = 'public' and tablename like 'vf\_%') = 0 and to_regprocedure('public.vf_db_mb()') is null and to_regprocedure('public.vf_store_run(jsonb)') is null and to_regprocedure('public.vf_store_obs(jsonb)') is null then 'ok   wave-verif rollback removes tables and functions' else 'FAIL: wave-verif rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-20-wave-verif.sql" >/dev/null
# 21/12/2026 m-wave-p2: νέες στήλες του vf_obs + νέα vf_store_obs (συλλέκτης vf6) — ΔΕΝ έχει εφαρμοστεί στην παραγωγή
$P -f "$ROOT/sql/2026-12-21-wave-verif-p2.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-21-wave-verif-p2.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/wave-verif-p2.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q FAIL; }
# [3ος γύρος P0.1] δύο ΠΡΑΓΜΑΤΙΚΕΣ συνδέσεις ταυτόχρονα: η ίδια νέα μέτρηση (X) και από μία δική της η καθεμία. Η Α κρατά τη συναλλαγή ανοιχτή 2″.
VFT="$($P -t -A -c "select (date_trunc('hour', now()) - interval '1 hour')::text")"   # κοινή ώρα παρατήρησης και για τις δύο συνδέσεις
VFR(){ echo "select public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station','CC','t','$VFT'::timestamptz,'src','DoM','sensor','','ws',5,'retrieved_utc',now()), jsonb_build_object('station','$1','t','$VFT'::timestamptz,'src','DoM','sensor','','ws',6,'retrieved_utc',now()))))"; }
( $P -t -A -c "begin; $(VFR CA); select pg_sleep(2); commit;" > "$D/ca.out" 2>&1 ) & CA=$!
sleep 0.7; $P -t -A -c "$(VFR CB)" > "$D/cb.out" 2>&1 && CBRC=0 || CBRC=$?; wait $CA && CARC=0 || CARC=$?
$P -t -A -c "select case when $CARC = 0 and $CBRC = 0 and (select count(*) from public.vf_obs where station in ('CC','CA','CB')) = 3 then 'ok   [r3:P0.1] two concurrent calls with the same new observation both succeed: three rows, no duplicate, no unique violation' else 'FAIL: [r3:P0.1] concurrent calls rc=$CARC/$CBRC ' || (select count(*) from public.vf_obs where station in ('CC','CA','CB')) end" | tee /dev/stderr | grep -q '^ok'
grep -q '"inserted": 1' "$D/cb.out" || { echo "FAIL: [r3:P0.1] the second call should have inserted exactly its own row: $(cat "$D/cb.out")"; exit 1; }
$P -f "$ROOT/sql/2026-12-21-wave-verif-p2-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-21-wave-verif-p2-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'vf_obs' and column_name in ('receipt_utc','rep','cor_n','hist')) = 4 and (select count(*) from public.vf_obs where hist is not null) > 0 and (select count(*) from public.vf_obs where receipt_utc is not null) > 0 and not ((public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'RB', 't', now() - interval '2 hours', 'src', 'DoM', 'sensor', '', 'ws', 5, 'retrieved_utc', now()))))) ? 'by_src') then 'ok   wave-verif-p2 rollback restores the old vf_store_obs and keeps every observation, the new columns and the correction history' else 'FAIL: wave-verif-p2 rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-21-wave-verif-p2.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'vf_obs' and column_name in ('receipt_utc','rep','cor_n','hist')) = 4 and ((public.vf_store_obs(jsonb_build_object('rows', '[]'::jsonb))) ? 'by_src') then 'ok   wave-verif-p2 re-applies after a rollback' else 'FAIL: wave-verif-p2 re-apply' end" | tee /dev/stderr | grep -q '^ok'
# m-wave-grid (vf7): είδος σημείου «grid» + ψευδο-μοντέλα με parent_id. Μόνο προσθήκες· δύο φορές (idempotent)· το rollback δεν σβήνει τίποτα.
$P -f "$ROOT/sql/2026-12-21-wave-grid.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-21-wave-grid.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/wave-grid.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q FAIL; }
$P -f "$ROOT/sql/2026-12-21-wave-grid-rollback.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from public.vf_points where kind = 'grid') = 3 and exists (select 1 from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.model_id = 193) then 'ok   grid rollback keeps every grid row' else 'FAIL: grid rollback lost data' end" | tee /dev/stderr | { ! grep -q FAIL; }
# 24/12/2026 m-vf-archive: ρόλος vf_reader (μόνο ανάγνωση των 6 vf_*) — ΔΕΝ έχει εφαρμοστεί στην παραγωγή. Και το εργαλείο αντιγράφου πάνω σε αληθινή βάση.
$P -f "$ROOT/sql/2026-12-21-wave-grid.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-24-vf-reader.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-24-vf-reader.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/vf-reader.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q FAIL; }
VF_SOCK="$D" VF_PORT="$PORT" VF_PSQL="$BIN/psql" VF_SU="$USR" python3 "$ROOT/tests/sql/vf-archive.test.py" 2>&1 | tee /dev/stderr | { ! grep -q FAIL; }
$P -f "$ROOT/sql/2026-12-24-vf-reader-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-24-vf-reader-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when not exists (select 1 from pg_roles where rolname = 'vf_reader') and not exists (select 1 from pg_policies where policyname = 'vf_reader_read') and (select count(*) from public.vf_obs where station = 'ZZT1') = 4 then 'ok   vf-reader rollback removes the role and its policies, and no vf_* row' else 'FAIL: vf-reader rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-24-vf-reader.sql" >/dev/null
$P -t -A -c "select case when exists (select 1 from pg_roles where rolname = 'vf_reader') and (select count(*) from pg_policies where policyname = 'vf_reader_read') = 6 then 'ok   vf-reader migration re-applies after a rollback' else 'FAIL: vf-reader re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 24/12/2026 m-safety-contact: η επαφή ασφαλείας ανά λογαριασμό (συνάρτηση + triggers) — ΔΕΝ έχει εφαρμοστεί στην παραγωγή
$P -c "create table if not exists public.safety_contacts (user_id uuid primary key default auth.uid() references auth.users on delete cascade, email text, tg_code text, tg_chat_id bigint, tg_name text, updated_at timestamptz not null default now()); alter table public.safety_contacts add column if not exists self_code text; alter table public.safety_contacts add column if not exists self_chat_id bigint; alter table public.safety_contacts enable row level security; drop policy if exists \"own contact\" on public.safety_contacts; create policy \"own contact\" on public.safety_contacts for all using (user_id = auth.uid()) with check (user_id = auth.uid()); grant all on public.safety_contacts to anon, authenticated, service_role" >/dev/null
$P -f "$ROOT/sql/2026-12-24-safety-contact.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-24-safety-contact.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/safety-contact.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q "FAIL\|ERROR"; }
$P -f "$ROOT/sql/2026-12-24-safety-contact-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2026-12-24-safety-contact-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when not exists (select 1 from pg_trigger where tgname in ('safety_contacts_guard','safety_trips_closed_guard')) and to_regprocedure('public.safety_contact_set(jsonb,integer)') is null and to_regclass('public.safety_quiet') is null and exists (select 1 from information_schema.columns where table_name = 'safety_contacts' and column_name = 'rev') then 'ok   safety-contact rollback removes the rules and keeps the columns' else 'FAIL: safety-contact rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2026-12-24-safety-contact.sql" >/dev/null
$P -t -A -c "select case when (select count(*) from pg_trigger where tgname in ('safety_contacts_guard','safety_trips_closed_guard')) = 2 and to_regprocedure('public.safety_contact_set(jsonb,integer)') is not null then 'ok   safety-contact re-applies after a rollback' else 'FAIL: safety-contact re-apply' end" | tee /dev/stderr | grep -q '^ok'
# 1/1/2027 m-wave-send: αναφορές κύματος (δικός τους πίνακας, προσθήκη και διαγραφή μόνο με κωδικό) — ΔΕΝ έχει εφαρμοστεί στην παραγωγή
$P -c "create table if not exists public.app_admins (user_id uuid primary key); create or replace function public.is_app_admin() returns boolean language sql stable security definer set search_path = public as 'select exists (select 1 from public.app_admins a where a.user_id = auth.uid())'; grant execute on function public.is_app_admin() to authenticated; alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role" >/dev/null   # όπως στο Supabase: νέοι πίνακες και συναρτήσεις ανοιχτά σε όλους, άρα το revoke δοκιμάζεται στ' αλήθεια
$P -f "$ROOT/sql/2027-01-01-wave-reports.sql" >/dev/null
$P -f "$ROOT/sql/2027-01-01-wave-reports.sql" >/dev/null   # idempotent
$P -t -A -f "$ROOT/tests/sql/wave-reports.test.sql" 2>&1 | grep -v "^$" | sed -e 's/^psql:[^ ]* NOTICE:  //' -e 's/^NOTICE:  //' | tee /dev/stderr | { ! grep -q "FAIL\|ERROR"; }
$P -f "$ROOT/sql/2027-01-01-wave-reports-open.sql" >/dev/null
$P -f "$ROOT/sql/2027-01-01-wave-reports.sql" >/dev/null   # ξανά το βασικό ΜΕΤΑ το άνοιγμα: δεν κλείνει τίποτα
$P -t -A -c "select case when (select open from public.wave_cfg) and has_function_privilege('anon','public.wave_report_add(jsonb)','execute') and has_function_privilege('anon','public.wave_report_delete(text)','execute') then 'ok   re-running the base script after opening keeps sending and deletion' else 'FAIL: wave-reports re-run after open' end" | tee /dev/stderr | grep -q '^ok'
# δύο πραγματικές συνδέσεις: η αναφορά κρατά τη συναλλαγή ανοιχτή 2″, η διαγραφή περιμένει και τη σβήνει (ποτέ «διαγράφηκε» ενώ μπαίνει μετά)
WRP="jsonb_build_object('v',1,'id','RACE-0000-0000-0001','pic',2,'ht',1,'at',to_char(now() at time zone 'utc','YYYY-MM-DD\"T\"HH24'),'ans',to_char(now() at time zone 'utc','YYYY-MM-DD\"T\"HH24'),'area',jsonb_build_array(34.7,32.4),'open',0.9,'sw',null,'per',6,'wind',12,'dir',jsonb_build_array(5,5,5),'age',3,'seen',0,'from','map','fac',1,'ver','1','alg','')"
( $P -t -A -c "begin; select public.wave_report_add($WRP); select pg_sleep(2); commit;" > "$D/wr1.out" 2>&1 ) & WR=$!
sleep 0.7; $P -t -A -c "select public.wave_report_delete('RACE-0000-0000-0001')" > "$D/wr2.out" 2>&1; wait $WR
$P -t -A -c "select case when (select count(*) from public.wave_reports) = 0 and (select count(*) from public.wave_gone where h = public.wave_hash('RACE000000000001')) = 1 then 'ok   concurrent add and delete: the report does not survive' else 'FAIL: wave race' end" | tee /dev/stderr | grep -q '^ok'
grep -q '"ok": true' "$D/wr1.out" && grep -q '"ok": true' "$D/wr2.out" || { echo "FAIL: wave race answers: $(cat "$D/wr1.out" "$D/wr2.out")"; exit 1; }
$P -f "$ROOT/sql/2027-01-01-wave-reports-rollback.sql" >/dev/null
$P -f "$ROOT/sql/2027-01-01-wave-reports-rollback.sql" >/dev/null   # idempotent
$P -t -A -c "select case when to_regprocedure('public.wave_report_add(jsonb)') is null and has_function_privilege('anon','public.wave_report_delete(text)','execute') and not (select open from public.wave_cfg) then 'ok   wave-reports rollback stops sending and keeps deletion' else 'FAIL: wave-reports rollback' end" | tee /dev/stderr | grep -q '^ok'
$P -f "$ROOT/sql/2027-01-01-wave-reports.sql" >/dev/null
$P -t -A -c "select case when to_regprocedure('public.wave_report_add(jsonb)') is not null and not (select open from public.wave_cfg) and not has_function_privilege('anon','public.wave_report_add(jsonb)','execute') and not has_function_privilege('anon','public.wave_reports_clean()','execute') then 'ok   wave-reports re-applies after a rollback, still closed' else 'FAIL: wave-reports re-apply' end" | tee /dev/stderr | grep -q '^ok'
