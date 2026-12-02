-- Alkyon B9 · μέτρηση χρήσης τεχνητών, ΜΟΝΟ συνολικοί αριθμοί (2/12/2026, για έγκριση Dinos πριν τρέξει στην παραγωγή).
-- Μία γραμμή ανά κινητό ανά μέρα, μόνο με τον διακόπτη «Βοήθησε την πρόγνωση» ανοιχτό:
--   μέρα, έκδοση εφαρμογής, πλατφόρμα και 6 μετρητές. ΧΩΡΙΣ user_id, θέση, ψάρι, τεχνητό ή οτιδήποτε ταυτίζει τον χρήστη.
-- Η εφαρμογή μόνο ΓΡΑΦΕΙ· κανείς δεν διαβάζει/αλλάζει/σβήνει από την εφαρμογή (μόνο ο διαχειριστής από το Supabase, συγκεντρωτικά).
-- Idempotent.
create table if not exists public.lure_usage_daily (
  id bigint generated always as identity primary key,
  day date not null check (day between date '2026-11-01' and (now() at time zone 'utc')::date + 1),
  app text not null check (app ~ '^[0-9]{1,2}\.[0-9]{1,3}\.[0-9]{1,4}$'),
  plat text not null check (plat in ('android','ios','web')),
  trips smallint not null default 0 check (trips between 0 and 50),
  trips_lure smallint not null default 0 check (trips_lure between 0 and 50),
  changes smallint not null default 0 check (changes between 0 and 500),
  fixes smallint not null default 0 check (fixes between 0 and 200),
  lock_acts smallint not null default 0 check (lock_acts between 0 and 500),
  watch_acts smallint not null default 0 check (watch_acts between 0 and 500),
  created_at timestamptz not null default now()
);
alter table public.lure_usage_daily enable row level security;
revoke all on public.lure_usage_daily from anon, authenticated;
grant insert (day, app, plat, trips, trips_lure, changes, fixes, lock_acts, watch_acts) on public.lure_usage_daily to anon, authenticated;
drop policy if exists lure_usage_insert on public.lure_usage_daily;
create policy lure_usage_insert on public.lure_usage_daily for insert to anon, authenticated with check (true);
comment on table public.lure_usage_daily is 'B9: ανώνυμοι συνολικοί αριθμοί χρήσης τεχνητών ανά κινητό ανά μέρα. Χωρίς user_id/θέση/ψάρια.';
