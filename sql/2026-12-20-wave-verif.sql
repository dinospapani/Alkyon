-- Alkyon · Κύμα Φάση 1Β (m-wave-1b, 20/12/2026, συλλέκτης vf2): πίνακες επαλήθευσης προγνώσεων (πρόγνωση ανά μοντέλο/run ↔ μετρήσεις σταθμών).
-- ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Θέλει χωριστό «ναι» του Dinos. Αναίρεση: sql/2026-12-20-wave-verif-rollback.sql.
-- Μόνο ο server (service_role) γράφει και διαβάζει: RLS χωρίς πολιτικές, και ΡΗΤΑ δικαιώματα στο service_role (όχι από προεπιλογές).
-- Τα jobs του pg_cron είναι σε ΧΩΡΙΣΤΟ αρχείο (sql/2026-12-20-wave-verif-cron.sql), με δικό τους «ναι». Τρέχει με ασφάλεια και δεύτερη φορά.
-- ΔΕΝ υπάρχει αυτόματο σβήσιμο runs: τίποτα δεν σβήνεται πριν βγουν τα ζεύγη πρόγνωσης–μέτρησης (Φάση 3). Το φρένο χώρου είναι στον συλλέκτη.

create table if not exists public.vf_points (
  id smallint primary key, code text not null unique, name text not null,
  lat double precision not null check (lat between -90 and 90), lon double precision not null check (lon between -180 and 180),
  kind text not null check (kind in ('station', 'sea')), station text,
  wave boolean not null default false, holdout boolean not null default false, active boolean not null default true);

-- mode: run = καθαρό run (Single Runs) · est = run με εκτιμώμενη ταυτότητα (κύμα) · product = ό,τι δείχνει η εφαρμογή (στιγμιότυπο, όχι run)
create table if not exists public.vf_models (
  id smallint primary key, code text not null unique, kind text not null check (kind in ('wind', 'wave')),
  mode text not null default 'run' check (mode in ('run', 'est', 'product')),
  horizon_h smallint not null default 168, active boolean not null default true);

-- ένα run ενός μοντέλου (ή ένα στιγμιότυπο προϊόντος). ident: exact = ρητό run= στο Single Runs · estimated = Forecast/Marine API με
-- metadata πριν και μετά · product = στιγμιότυπο. retrieved_utc = πότε ΟΛΟΚΛΗΡΩΘΗΚΕ η πρώτη λήψη (μένει)· last_attempt_utc = τελευταία προσπάθεια.
create table if not exists public.vf_runs (
  id bigint generated always as identity primary key,
  model_id smallint not null references public.vf_models(id),
  run_utc timestamptz not null, available_utc timestamptz, data_end_utc timestamptz,
  retrieved_utc timestamptz not null, last_attempt_utc timestamptz not null,
  ident text not null check (ident in ('exact', 'estimated', 'product')),
  collector text not null,
  status text not null default 'failed' check (status in ('ok', 'partial', 'failed')),
  n_points smallint not null default 0, info jsonb not null default '{}'::jsonb,
  unique (model_id, run_utc),
  check (available_utc is null or available_utc >= run_utc));

-- μία σειρά τιμών ανά run, σημείο και μεταβλητή. valid = t0 + i × step_min. NULL = λείπει (ποτέ 0).
-- var: 1 ταχύτητα ανέμου (kn×10) · 2 διεύθυνση (°) · 3 ριπή (kn×10) · 4 πίεση (hPa×10) ·
--      10/13/16 ύψος κύματος/κύματος ανέμου/swell (cm) · 11/14/17 διεύθυνση (°) · 12/15/18 περίοδος (s×10)
-- cell_*: το κελί του μοντέλου που επέστρεψε το API και η επιλογή (land/sea) · api: s = Single Runs, f = Forecast/Marine ·
-- retrieved_utc: πότε λήφθηκε ΑΥΤΗ η σειρά (οι επαναλήψεις συμπληρώνουν μόνο ό,τι λείπει, με τη δική τους ώρα).
create table if not exists public.vf_fc (
  run_id bigint not null references public.vf_runs(id) on delete cascade,
  point_id smallint not null references public.vf_points(id),
  var smallint not null check (var in (1, 2, 3, 4, 10, 11, 12, 13, 14, 15, 16, 17, 18)),
  t0 timestamptz not null, step_min smallint not null default 60 check (step_min > 0),
  vals smallint[] not null check (cardinality(vals) > 0),
  cell_lat real, cell_lon real, cell_sel text check (cell_sel in ('land', 'sea')),
  api text not null check (api in ('s', 'f')), retrieved_utc timestamptz not null,
  primary key (run_id, point_id, var));

create table if not exists public.vf_stations (
  code text not null, src text not null, name text, lat double precision, lon double precision, elev real,
  primary key (code, src));

-- μετρήσεις σταθμών: t = ώρα ΠΑΡΑΤΗΡΗΣΗΣ · ws/wg kn×10 (wg NULL = το δελτίο δεν έχει ριπή, ΟΧΙ μηδενική ριπή) · wd μοίρες (NULL με wd_vrb = μεταβλητή)
-- pres hPa×10 με τον τύπο της · rtype METAR / SPECI / DoM · raw = το ακατέργαστο δελτίο (METAR)
create table if not exists public.vf_obs (
  station text not null, t timestamptz not null, src text not null,
  rtype text, ws smallint, wd smallint, wd_vrb boolean not null default false, wg smallint,
  pres smallint, pres_type text check (pres_type in ('slp', 'qnh', 'msl', 'station')),
  report_utc timestamptz, raw text, retrieved_utc timestamptz not null default now(),
  primary key (station, t, src));

do $$ declare t text; begin
  foreach t in array array['vf_points', 'vf_models', 'vf_runs', 'vf_fc', 'vf_stations', 'vf_obs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

-- μέγεθος βάσης σε MB: ο συλλέκτης σταματά να γράφει στα 350 MB (το Free έχει 500)
create or replace function public.vf_db_mb() returns numeric language sql stable security definer set search_path = pg_catalog as
$$ select round(pg_database_size(current_database()) / 1048576.0, 1) $$;

-- Εγγραφή ενός run σε ΜΙΑ συναλλαγή: κεφαλίδα + σειρές + πληρότητα + κατάσταση. Αν κάτι αποτύχει, δεν μένει τίποτα μισό.
-- Η πρώτη λήψη μένει (retrieved_utc, ident, σειρές)· νέα προσπάθεια προσθέτει ΜΟΝΟ ό,τι λείπει (on conflict do nothing).
-- Πληρότητα από τα ΑΠΟΘΗΚΕΥΜΕΝΑ: σημεία που έχουν την υποχρεωτική μεταβλητή (req_var) + σημεία όπου το μοντέλο δεν έχει τιμή (nodata).
create or replace function public.vf_store_run(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_catalog as $$
declare rid bigint; n int; nod int; st text; ins int := 0;
begin
  if p is null or (p->>'expected')::int < 1 or (p->>'req_var') is null then raise exception 'vf_store_run: bad input'; end if;
  insert into public.vf_runs (model_id, run_utc, available_utc, data_end_utc, retrieved_utc, last_attempt_utc, ident, collector, status, info)
  values ((p->>'model_id')::smallint, (p->>'run_utc')::timestamptz, (p->>'available_utc')::timestamptz, (p->>'data_end_utc')::timestamptz,
          (p->>'retrieved_utc')::timestamptz, (p->>'retrieved_utc')::timestamptz, p->>'ident', p->>'collector', 'failed',
          coalesce(p->'info', '{}'::jsonb) || jsonb_build_object('nodata', coalesce(p->'nodata', '[]'::jsonb)))
  on conflict (model_id, run_utc) do update set last_attempt_utc = excluded.last_attempt_utc,
    info = public.vf_runs.info || excluded.info || jsonb_build_object('nodata',
      (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements(coalesce(public.vf_runs.info->'nodata', '[]'::jsonb) || coalesce(p->'nodata', '[]'::jsonb)) x))
  returning id into rid;
  if jsonb_typeof(p->'rows') = 'array' and jsonb_array_length(p->'rows') > 0 then
    insert into public.vf_fc (run_id, point_id, var, t0, step_min, vals, cell_lat, cell_lon, cell_sel, api, retrieved_utc)
    select rid, (r->>'point_id')::smallint, (r->>'var')::smallint, (r->>'t0')::timestamptz, (r->>'step_min')::smallint,
      (select array_agg(case when jsonb_typeof(e) = 'null' then null else (e #>> '{}')::smallint end order by o) from jsonb_array_elements(r->'vals') with ordinality as v(e, o)),
      (r->>'cell_lat')::real, (r->>'cell_lon')::real, r->>'cell_sel', r->>'api', (r->>'retrieved_utc')::timestamptz
    from jsonb_array_elements(p->'rows') r
    on conflict (run_id, point_id, var) do nothing;
    get diagnostics ins = row_count;
  end if;
  select count(distinct point_id) into n from public.vf_fc where run_id = rid and var = (p->>'req_var')::smallint;
  select count(*) into nod from (select distinct x from public.vf_runs, jsonb_array_elements(info->'nodata') x where id = rid) q
    where not exists (select 1 from public.vf_fc f where f.run_id = rid and f.var = (p->>'req_var')::smallint and f.point_id = (q.x #>> '{}')::smallint);
  st := case when n > 0 and n + nod >= (p->>'expected')::int then 'ok' when n > 0 then 'partial' else 'failed' end;
  update public.vf_runs set n_points = n, status = st where id = rid;
  return jsonb_build_object('id', rid, 'status', st, 'n', n, 'nodata', nod, 'inserted', ins);
end $$;

revoke all on function public.vf_db_mb() from public, anon, authenticated;
revoke all on function public.vf_store_run(jsonb) from public, anon, authenticated;
grant execute on function public.vf_db_mb() to service_role;
grant execute on function public.vf_store_run(jsonb) to service_role;
