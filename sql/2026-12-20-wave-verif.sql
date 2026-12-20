-- Alkyon · Κύμα Φάση 1Β (m-wave-1b, 20/12/2026): πίνακες επαλήθευσης προγνώσεων (πρόγνωση ανά μοντέλο/run ↔ μετρήσεις σταθμών).
-- ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Θέλει χωριστό «ναι» του Dinos. Αναίρεση: sql/2026-12-20-wave-verif-rollback.sql.
-- Μόνο ο server (service_role) γράφει και διαβάζει: RLS χωρίς πολιτικές, όπως job_state / wind_cache. Καμία σχέση με πίνακες χρηστών.
-- Τα jobs του pg_cron είναι σε ΧΩΡΙΣΤΟ αρχείο (sql/2026-12-20-wave-verif-cron.sql), με δικό τους «ναι». Τρέχει με ασφάλεια και δεύτερη φορά.

create table if not exists public.vf_points (
  id smallint primary key, code text not null unique, name text not null,
  lat double precision not null check (lat between -90 and 90), lon double precision not null check (lon between -180 and 180),
  kind text not null check (kind in ('station', 'sea')), station text,
  wave boolean not null default false, holdout boolean not null default false, active boolean not null default true);

create table if not exists public.vf_models (
  id smallint primary key, code text not null unique, kind text not null check (kind in ('wind', 'wave')),
  horizon_h smallint not null default 168, active boolean not null default true);

-- ένα run ενός μοντέλου: πότε ξεκίνησε (run_utc), πότε έγινε διαθέσιμο στο Open-Meteo, πότε το πήραμε
create table if not exists public.vf_runs (
  id bigint generated always as identity primary key,
  model_id smallint not null references public.vf_models(id),
  run_utc timestamptz not null, available_utc timestamptz, retrieved_utc timestamptz not null default now(),
  status text not null default 'ok' check (status in ('ok', 'partial', 'failed')),
  n_points smallint not null default 0, info jsonb not null default '{}'::jsonb,
  unique (model_id, run_utc));

-- μία σειρά τιμών ανά run, σημείο και μεταβλητή. valid = t0 + i × step_min. NULL = λείπει (ποτέ 0).
-- var: 1 ταχύτητα ανέμου (kn×10) · 2 διεύθυνση (°) · 3 ριπή (kn×10) · 4 πίεση (hPa×10) ·
--      10/13/16 ύψος κύματος/κύματος ανέμου/swell (cm) · 11/14/17 διεύθυνση (°) · 12/15/18 περίοδος (s×10)
create table if not exists public.vf_fc (
  run_id bigint not null references public.vf_runs(id) on delete cascade,
  point_id smallint not null references public.vf_points(id),
  var smallint not null, t0 timestamptz not null, step_min smallint not null default 60 check (step_min > 0),
  vals smallint[] not null,
  primary key (run_id, point_id, var));

create table if not exists public.vf_stations (
  code text not null, src text not null, name text, lat double precision, lon double precision,
  primary key (code, src));

-- μετρήσεις σταθμών: ws/wg σε kn×10, wd σε μοίρες, pres σε hPa×10
create table if not exists public.vf_obs (
  station text not null, t timestamptz not null, src text not null,
  ws smallint, wd smallint, wg smallint, pres smallint,
  retrieved_utc timestamptz not null default now(),
  primary key (station, t, src));

do $$ declare t text; begin
  foreach t in array array['vf_points', 'vf_models', 'vf_runs', 'vf_fc', 'vf_stations', 'vf_obs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- μέγεθος βάσης σε MB: ο συλλέκτης σταματά να γράφει προγνώσεις στα 350 MB (το Free έχει 500)
create or replace function public.vf_db_mb() returns numeric language sql stable security definer set search_path = pg_catalog as
$$ select round(pg_database_size(current_database()) / 1048576.0, 1) $$;
revoke all on function public.vf_db_mb() from public, anon, authenticated;
grant execute on function public.vf_db_mb() to service_role;

-- καθάρισμα: μετά από 90 μέρες μένουν μόνο τα runs 00 και 12 UTC· μετρήσεις σταθμών κρατιούνται 400 μέρες
create or replace function public.vf_clean() returns int language plpgsql security definer set search_path = public, pg_catalog as $$
declare n int; begin
  delete from public.vf_runs where run_utc < now() - interval '90 days' and extract(hour from run_utc at time zone 'UTC') not in (0, 12);
  get diagnostics n = row_count;
  delete from public.vf_obs where t < now() - interval '400 days';
  return n;
end $$;
revoke all on function public.vf_clean() from public, anon, authenticated;
grant execute on function public.vf_clean() to service_role;
