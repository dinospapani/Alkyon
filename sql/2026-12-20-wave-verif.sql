-- Alkyon · Κύμα Φάση 1Β (m-wave-1b, 20/12/2026, συλλέκτης vf5): πίνακες επαλήθευσης προγνώσεων (πρόγνωση ανά μοντέλο/run ↔ μετρήσεις σταθμών).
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

-- ένα run ενός μοντέλου (ή ένα στιγμιότυπο προϊόντος). Η ταυτότητα και η ώρα λήψης βγαίνουν ΑΠΟ ΤΙΣ ΑΠΟΘΗΚΕΥΜΕΝΕΣ ΣΕΙΡΕΣ (vf_store_run):
-- ident: exact = όλες οι σειρές από Single Runs (ρητό run=) · estimated = όλες από Forecast/Marine API · mixed = και από τα δύο ·
--        product = στιγμιότυπο · NULL = καμία σειρά ακόμη.
-- retrieved_utc = πότε λήφθηκε η ΠΡΩΤΗ αποθηκευμένη σειρά (NULL αν καμία) · first_attempt_utc / last_attempt_utc = πρώτη / τελευταία προσπάθεια.
create table if not exists public.vf_runs (
  id bigint generated always as identity primary key,
  model_id smallint not null references public.vf_models(id),
  run_utc timestamptz not null, available_utc timestamptz, data_end_utc timestamptz,
  retrieved_utc timestamptz, first_attempt_utc timestamptz not null, last_attempt_utc timestamptz not null,
  ident text check (ident in ('exact', 'estimated', 'mixed', 'product')),
  collector text not null,
  status text not null default 'failed' check (status in ('ok', 'partial', 'failed')),
  n_points smallint not null default 0, info jsonb not null default '{}'::jsonb,
  unique (model_id, run_utc),
  check (available_utc is null or available_utc >= run_utc),
  check (status = 'failed' or (ident is not null and retrieved_utc is not null)));

-- μία σειρά τιμών ανά run, σημείο και μεταβλητή. valid = t0 + i × step_min. NULL = λείπει (ποτέ 0).
-- var: 1 ταχύτητα ανέμου (kn×10) · 2 διεύθυνση (°) · 3 ριπή (kn×10) · 4 πίεση (hPa×10) ·
--      10/13/16 ύψος κύματος/κύματος ανέμου/swell (cm) · 11/14/17 διεύθυνση (°) · 12/15/18 περίοδος (s×10)
-- cell_*: το κελί του μοντέλου που επέστρεψε το API και η επιλογή (land/sea) · api: s = Single Runs, f = Forecast/Marine ·
-- retrieved_utc: πότε λήφθηκε ΑΥΤΗ η σειρά.
-- n_valid / n_exp: πόσες τιμές υπάρχουν / πόσες έπρεπε (από το πραγματικό μήκος του run). Το n_valid ελέγχεται με τον ίδιο τον πίνακα τιμών.
-- ver: έκδοση της σειράς. Σειρά που γράφτηκε ΔΕΝ αλλάζει ποτέ. Μεταγενέστερη λήψη για το ίδιο run/σημείο/μεταβλητή γράφεται δίπλα της ως
--      ver + 1, με τη δική της ώρα λήψης, όταν έχει ΠΕΡΙΣΣΟΤΕΡΕΣ έγκυρες τιμές ή έστω ΜΙΑ έγκυρη ώρα που δεν έχει καμία προηγούμενη έκδοση.
--      Δύο αναγνώσεις (Φάση 3): (α) ολόκληρη έκδοση όπως παραλήφθηκε = ανακατασκευή μιας συγκεκριμένης λήψης· (β) τιμή ΑΝΑ ΩΡΑ = για κάθε ώρα
--      ισχύος η τιμή της πρώτης έκδοσης που την έχει, με retrieved_utc ≤ τη στιγμή που ενδιαφέρει = τι ήταν γνωστό τότε. Η μεγαλύτερη ver
--      μόνη της ΔΕΝ αρκεί: μια ώρα μπορεί να υπάρχει μόνο σε παλαιότερη έκδοση.
create table if not exists public.vf_fc (
  run_id bigint not null references public.vf_runs(id) on delete cascade,
  point_id smallint not null references public.vf_points(id),
  var smallint not null check (var in (1, 2, 3, 4, 10, 11, 12, 13, 14, 15, 16, 17, 18)),
  t0 timestamptz not null, step_min smallint not null default 60 check (step_min > 0),
  vals smallint[] not null check (cardinality(vals) > 0),
  n_valid smallint not null check (n_valid > 0), n_exp smallint not null check (n_exp >= n_valid),
  ver smallint not null default 1 check (ver >= 1),
  check (n_valid = cardinality(array_remove(vals, null)) and n_exp >= cardinality(vals)),
  cell_lat real, cell_lon real, cell_sel text check (cell_sel in ('land', 'sea')),
  api text not null check (api in ('s', 'f')), retrieved_utc timestamptz not null,
  primary key (run_id, point_id, var, ver));

-- θέσεις σταθμών. loc = έκδοση θέσης: η πρώτη θέση που είδαμε είναι loc 1 και ΔΕΝ αλλάζει. Αν ο πάροχος δώσει θέση που απέχει πάνω από
-- 0,003° (~300 m) από κάθε γνωστή, γράφεται ως νέα έκδοση (loc + 1). Κάθε μέτρηση γράφει το loc της (vf_obs.loc).
create table if not exists public.vf_stations (
  code text not null, src text not null, loc smallint not null default 1 check (loc >= 1),
  name text, lat double precision not null, lon double precision not null, elev real, first_seen_utc timestamptz not null default now(),
  colocated_with text,   -- ίδιο όργανο/θέση με άλλον σταθμό (π.χ. METAR και ΤΜ στο ίδιο αεροδρόμιο): συμπληρώνεται με το χέρι, για τη Φάση 3
  primary key (code, src, loc));

-- μετρήσεις σταθμών: t = ώρα ΠΑΡΑΤΗΡΗΣΗΣ · sensor = αισθητήρας μέσα στον σταθμό (π.χ. «RUNWAY 22»· '' όταν είναι ένας) ·
-- ws/wg kn×10 (wg NULL = το δελτίο δεν έχει ριπή, ΟΧΙ μηδενική ριπή) · wd μοίρες (NULL με wd_vrb = μεταβλητή) · pres hPa×10 με τον τύπο της ·
-- rtype METAR / SPECI / DoM · raw = το ακατέργαστο δελτίο · retrieved_utc = ΠΡΩΤΗ παραλαβή (δεν αλλάζει) · is_cor = διορθωμένο δελτίο ·
-- loc = έκδοση θέσης του σταθμού όταν ήρθε η μέτρηση (vf_stations.loc· NULL = ο πάροχος δεν έδωσε θέση). loc > 1 = ο σταθμός δηλώθηκε σε
-- άλλη θέση από την αρχική: η μέτρηση ΔΕΝ μπαίνει σε σύγκριση με το σημείο πρόγνωσης πριν αξιολογηθεί.
create table if not exists public.vf_obs (
  station text not null, t timestamptz not null, src text not null, sensor text not null default '',
  rtype text, ws smallint check (ws >= 0), wd smallint check (wd between 0 and 360), wd_vrb boolean not null default false, wg smallint check (wg >= 0),
  pres smallint, pres_type text check (pres_type in ('slp', 'qnh', 'msl', 'station')),
  report_utc timestamptz, raw text, is_cor boolean not null default false,
  retrieved_utc timestamptz not null default now(), updated_utc timestamptz, loc smallint,
  primary key (station, t, src, sensor));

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

-- Εγγραφή ενός run σε ΜΙΑ συναλλαγή: κεφαλίδα + σειρές + πληρότητα + ταυτότητα + κατάσταση. Αν κάτι αποτύχει, δεν μένει τίποτα μισό.
-- Σειρά που υπάρχει δεν αλλάζει. Νέα προσπάθεια γράφει: (α) ό,τι λείπει, ως ver 1· (β) νέα έκδοση (ver + 1) ΜΟΝΟ αν φέρνει περισσότερες
-- έγκυρες τιμές από κάθε αποθηκευμένη έκδοση της ίδιας σειράς, Ή έστω μία έγκυρη ώρα ισχύος (t0 + i × βήμα) που δεν έχει καμία αποθηκευμένη
-- έκδοση (δύο λήψεις με διαφορετικά κενά κρατιούνται και οι δύο). Λήψη που δεν φέρνει τίποτα νέο δεν γράφεται.
-- Σημείο πλήρες = κάποια έκδοση της υποχρεωτικής μεταβλητής (req_var) έχει n_valid ≥ 90% του n_exp. «Χωρίς κάλυψη» (nocover) μετρά ως πλήρες
-- μόνο για τα ζεύγη που δηλώνει ρητά ο συλλέκτης, και μόνο όσο δεν υπάρχει καμία σειρά εκεί. Κάθε άλλο κενό = ελλιπές.
create or replace function public.vf_store_run(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_catalog as $$
declare rid bigint; n int; nc int; st text; ins int := 0; idn text; rt timestamptz; mk text; req smallint;
begin
  if p is null or (p->>'expected')::int < 1 or (p->>'req_var') is null or (p->>'attempt_utc') is null then raise exception 'vf_store_run: bad input'; end if;
  req := (p->>'req_var')::smallint;
  select kind into mk from public.vf_models where id = (p->>'model_id')::smallint;
  if mk is null then raise exception 'vf_store_run: unknown model'; end if;
  insert into public.vf_runs (model_id, run_utc, available_utc, data_end_utc, first_attempt_utc, last_attempt_utc, collector, status, info)
  values ((p->>'model_id')::smallint, (p->>'run_utc')::timestamptz, (p->>'available_utc')::timestamptz, (p->>'data_end_utc')::timestamptz,
          (p->>'attempt_utc')::timestamptz, (p->>'attempt_utc')::timestamptz, p->>'collector', 'failed',
          coalesce(p->'info', '{}'::jsonb) || jsonb_build_object('nocover', coalesce(p->'nocover', '[]'::jsonb)))
  on conflict (model_id, run_utc) do update set last_attempt_utc = excluded.last_attempt_utc,
    info = (public.vf_runs.info - 'err' - 'miss') || excluded.info
  returning id into rid;
  if jsonb_typeof(p->'rows') = 'array' and jsonb_array_length(p->'rows') > 0 then
    if exists (select 1 from jsonb_array_elements(p->'rows') r where ((r->>'var')::smallint < 10) <> (mk = 'wind')) then
      raise exception 'vf_store_run: variable does not belong to a % model', mk using errcode = 'check_violation'; end if;
    insert into public.vf_fc (run_id, point_id, var, ver, t0, step_min, vals, n_valid, n_exp, cell_lat, cell_lon, cell_sel, api, retrieved_utc)
    select rid, q.point_id, q.var, coalesce(o.mv, 0) + 1, q.t0, q.step_min, q.vals, q.n_valid, q.n_exp, q.cell_lat, q.cell_lon, q.cell_sel, q.api, q.retrieved_utc
    from (select distinct on ((r->>'point_id')::smallint, (r->>'var')::smallint)
        (r->>'point_id')::smallint as point_id, (r->>'var')::smallint as var, (r->>'t0')::timestamptz as t0, (r->>'step_min')::smallint as step_min,
        (select array_agg(case when jsonb_typeof(e) = 'null' then null else (e #>> '{}')::smallint end order by k) from jsonb_array_elements(r->'vals') with ordinality as v(e, k)) as vals,
        (r->>'n_valid')::smallint as n_valid, (r->>'n_exp')::smallint as n_exp, (r->>'cell_lat')::real as cell_lat, (r->>'cell_lon')::real as cell_lon,
        r->>'cell_sel' as cell_sel, r->>'api' as api, (r->>'retrieved_utc')::timestamptz as retrieved_utc
      from jsonb_array_elements(p->'rows') r
      order by (r->>'point_id')::smallint, (r->>'var')::smallint, (r->>'n_valid')::smallint desc) q
    left join lateral (select max(f.ver) as mv, max(f.n_valid) as mn from public.vf_fc f where f.run_id = rid and f.point_id = q.point_id and f.var = q.var) o on true
    where o.mv is null or q.n_valid > o.mn or exists (
      select 1 from unnest(q.vals) with ordinality as nv(v, i)
      where nv.v is not null and not exists (
        select 1 from public.vf_fc f, unnest(f.vals) with ordinality as ov(v, j)
        where f.run_id = rid and f.point_id = q.point_id and f.var = q.var and ov.v is not null
          and f.t0 + ((ov.j - 1) * f.step_min) * interval '1 minute' = q.t0 + ((nv.i - 1) * q.step_min) * interval '1 minute'));
    get diagnostics ins = row_count;
  end if;
  select count(distinct point_id) into n from public.vf_fc where run_id = rid and var = req and n_valid * 10 >= n_exp * 9;
  select count(*) into nc from (select distinct (x #>> '{}')::smallint as pid from jsonb_array_elements(coalesce(p->'nocover', '[]'::jsonb)) x) q
    where not exists (select 1 from public.vf_fc f where f.run_id = rid and f.var = req and f.point_id = q.pid);
  select case when count(*) = 0 then null when coalesce((p->>'product')::boolean, false) then 'product' when bool_and(api = 's') then 'exact' when bool_and(api = 'f') then 'estimated' else 'mixed' end,
         min(retrieved_utc) into idn, rt from public.vf_fc where run_id = rid;
  st := case when n > 0 and n + nc >= (p->>'expected')::int then 'ok' when n > 0 then 'partial' else 'failed' end;
  update public.vf_runs set n_points = n, status = st, ident = idn, retrieved_utc = rt where id = rid;
  return jsonb_build_object('id', rid, 'status', st, 'n', n, 'nocover', nc, 'inserted', ins, 'ident', idn);
end $$;

-- Εγγραφή μετρήσεων σε ΜΙΑ συναλλαγή. ΠΡΩΤΑ η θέση κάθε σταθμού (p.stations): αν ταιριάζει με γνωστή έκδοση θέσης (±0,003°) παίρνει το loc
-- της· αλλιώς γράφεται ΝΕΑ έκδοση (η παλιά δεν αλλάζει ποτέ). ΜΕΤΑ οι μετρήσεις, καθεμία με το loc του σταθμού της.
-- Η πρώτη παραλαβή μένει (ούτε η ώρα της αλλάζει). Αντικαθίσταται ΜΟΝΟ από διορθωμένο δελτίο (COR), ποτέ το αντίστροφο.
-- COR χωρίς θέση κρατά το loc της αρχικής μέτρησης· COR με θέση γράφει το δικό του.
-- moved = σταθμοί που σε αυτή την κλήση δηλώθηκαν σε θέση άλλη από την αρχική (loc > 1): εμφανίζεται όσο διαρκεί.
create or replace function public.vf_store_obs(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_catalog as $$
declare ins int := 0; cor int := 0; locs jsonb := '{}'::jsonb; moved jsonb := '[]'::jsonb; s record; l smallint;
begin
  for s in select distinct on (r->>'code', r->>'src') r->>'code' as code, r->>'src' as src, r->>'name' as name,
      (r->>'lat')::double precision as lat, (r->>'lon')::double precision as lon, (r->>'elev')::real as elev
    from jsonb_array_elements(coalesce(p->'stations', '[]'::jsonb)) r
    where r->>'code' is not null and r->>'src' is not null and (r->>'lat') is not null and (r->>'lon') is not null order by r->>'code', r->>'src' loop
    select v.loc into l from public.vf_stations v where v.code = s.code and v.src = s.src and abs(v.lat - s.lat) <= 0.003 and abs(v.lon - s.lon) <= 0.003 order by v.loc limit 1;
    if l is null then
      select coalesce(max(v.loc), 0) + 1 into l from public.vf_stations v where v.code = s.code and v.src = s.src;
      insert into public.vf_stations (code, src, loc, name, lat, lon, elev, first_seen_utc) values (s.code, s.src, l, s.name, s.lat, s.lon, s.elev, coalesce((p->>'at')::timestamptz, now()));
    end if;
    locs := locs || jsonb_build_object(s.code || '|' || s.src, l);
    if l > 1 then moved := moved || to_jsonb(s.code || '|' || s.src); end if;
  end loop;
  with x as (
    select r->>'station' as station, (r->>'t')::timestamptz as t, r->>'src' as src, coalesce(r->>'sensor', '') as sensor, r->>'rtype' as rtype,
      (r->>'ws')::smallint as ws, (r->>'wd')::smallint as wd, coalesce((r->>'wd_vrb')::boolean, false) as wd_vrb, (r->>'wg')::smallint as wg,
      (r->>'pres')::smallint as pres, r->>'pres_type' as pres_type, (r->>'report_utc')::timestamptz as report_utc, r->>'raw' as raw,
      coalesce((r->>'is_cor')::boolean, false) as is_cor, (r->>'retrieved_utc')::timestamptz as retrieved_utc,
      (locs->>((r->>'station') || '|' || (r->>'src')))::smallint as loc
    from jsonb_array_elements(coalesce(p->'rows', '[]'::jsonb)) r),
  u as (update public.vf_obs o set rtype = x.rtype, ws = x.ws, wd = x.wd, wd_vrb = x.wd_vrb, wg = x.wg, pres = x.pres, pres_type = x.pres_type,
      report_utc = x.report_utc, raw = x.raw, is_cor = true, updated_utc = x.retrieved_utc, loc = coalesce(x.loc, o.loc)
    from x where o.station = x.station and o.t = x.t and o.src = x.src and o.sensor = x.sensor and x.is_cor and not o.is_cor returning 1),
  i as (insert into public.vf_obs (station, t, src, sensor, rtype, ws, wd, wd_vrb, wg, pres, pres_type, report_utc, raw, is_cor, retrieved_utc, loc)
    select distinct on (station, t, src, sensor) station, t, src, sensor, rtype, ws, wd, wd_vrb, wg, pres, pres_type, report_utc, raw, is_cor, retrieved_utc, loc from x order by station, t, src, sensor, is_cor desc
    on conflict (station, t, src, sensor) do nothing returning 1)
  select (select count(*) from i), (select count(*) from u) into ins, cor;
  return jsonb_build_object('inserted', ins, 'corrected', cor, 'moved', moved);
end $$;

revoke all on function public.vf_db_mb() from public, anon, authenticated;
revoke all on function public.vf_store_run(jsonb) from public, anon, authenticated;
revoke all on function public.vf_store_obs(jsonb) from public, anon, authenticated;
grant execute on function public.vf_db_mb() to service_role;
grant execute on function public.vf_store_run(jsonb) to service_role;
grant execute on function public.vf_store_obs(jsonb) to service_role;
