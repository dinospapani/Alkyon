-- m-wave-1b (vf5): πίνακες επαλήθευσης (vf_*) και οι RPC vf_store_run / vf_store_obs. Τυπώνει «ok …» ή «FAIL …». Όλες οι ημερομηνίες είναι σχετικές με το now().
select date_trunc('hour', now()) - interval '6 hours' as r0 \gset
insert into public.vf_points (id, code, name, lat, lon, kind) values (1, 'LCLK', 'Larnaca', 34.87, 33.62, 'station'), (2, 'SEA', 'Sea', 34.7, 32.3, 'sea') on conflict do nothing;
insert into public.vf_models (id, code, kind, mode) values (1, 'ecmwf_ifs025', 'wind', 'run'), (2, 'icon_seamless', 'wind', 'product'), (3, 'ecmwf_wam025', 'wave', 'est') on conflict do nothing;
-- βοηθητικά μόνο για το test: μία σειρά και μία κλήση
create or replace function pg_temp.s(pt int, v int, vals jsonb, api text, at timestamptz, t0 timestamptz, nexp int default null) returns jsonb language sql as
$$ select jsonb_build_object('point_id', pt, 'var', v, 't0', t0, 'step_min', 60, 'vals', vals, 'n_valid', (select count(*) from jsonb_array_elements(vals) e where jsonb_typeof(e) <> 'null'),
     'n_exp', coalesce(nexp, jsonb_array_length(vals)), 'cell_lat', 34.85, 'cell_lon', 33.6, 'cell_sel', 'land', 'api', api, 'retrieved_utc', at) $$;
create or replace function pg_temp.run(model int, run timestamptz, at timestamptz, rows jsonb, nocover jsonb default '[]', product boolean default false, req int default 1) returns jsonb language sql as
$$ select public.vf_store_run(jsonb_build_object('model_id', model, 'run_utc', run, 'available_utc', case when product then null else run + interval '5 hours' end, 'attempt_utc', at, 'product', product,
     'collector', 'vf5', 'expected', 2, 'req_var', req, 'nocover', nocover, 'info', jsonb_build_object('tries', 1), 'rows', rows)) $$;
-- 1η προσπάθεια: μόνο το σημείο 1 (ταχύτητα + πίεση) → partial, exact
select pg_temp.run(1, :'r0', :'r0'::timestamptz + interval '5 hours 20 minutes', jsonb_build_array(pg_temp.s(1, 1, '[50,null,70,80,90,100,110,120,130,140]', 's', :'r0'::timestamptz + interval '5 hours 20 minutes', :'r0'),
  pg_temp.s(1, 4, '[10262]', 's', :'r0'::timestamptz + interval '5 hours 20 minutes', :'r0'))) as a \gset
select case when (:'a'::jsonb->>'status') = 'partial' and (:'a'::jsonb->>'n') = '1' and (:'a'::jsonb->>'inserted') = '2' and (:'a'::jsonb->>'ident') = 'exact' then 'ok   first attempt with one of two points is partial' else 'FAIL: first attempt ' || :'a' end;
select case when (select vals[2] is null and vals[3] = 70 and vals[1] = 50 and n_valid = 9 and n_exp = 10 from public.vf_fc where var = 1 and point_id = 1) then 'ok   missing values stay NULL inside a series, with n_valid / n_exp' else 'FAIL: null in series' end;
select case when (select t0 + (2 * step_min) * interval '1 minute' = :'r0'::timestamptz + interval '2 hours' from public.vf_fc where var = 1 and point_id = 1) then 'ok   valid time = t0 + i × step' else 'FAIL: valid time' end;
-- 2η προσπάθεια από το άλλο API: φέρνει το σημείο 2 και ΔΙΑΦΟΡΕΤΙΚΕΣ τιμές για το σημείο 1 → συμπληρώνει μόνο ό,τι λείπει· ταυτότητα mixed
select pg_temp.run(1, :'r0', :'r0'::timestamptz + interval '5 hours 35 minutes', jsonb_build_array(pg_temp.s(1, 1, '[99,null,99]', 'f', :'r0'::timestamptz + interval '5 hours 35 minutes', :'r0'),
  pg_temp.s(2, 1, '[30,31]', 'f', :'r0'::timestamptz + interval '5 hours 35 minutes', :'r0'))) as b \gset
select case when (:'b'::jsonb->>'status') = 'ok' and (:'b'::jsonb->>'n') = '2' and (:'b'::jsonb->>'inserted') = '1' and (:'b'::jsonb->>'ident') = 'mixed' then 'ok   retry fills only what was missing; rows from both APIs make the run mixed' else 'FAIL: retry ' || :'b' end;
select case when (select vals[1] = 50 and api = 's' from public.vf_fc where var = 1 and point_id = 1) and (select api = 'f' and retrieved_utc = :'r0'::timestamptz + interval '5 hours 35 minutes' from public.vf_fc where point_id = 2)
  then 'ok   first valid retrieval is kept; each series has its own retrieval time' else 'FAIL: mixed retrievals' end;
select case when (select count(*) = 1 and min(ident) = 'mixed' and min(retrieved_utc) = :'r0'::timestamptz + interval '5 hours 20 minutes' and min(first_attempt_utc) = :'r0'::timestamptz + interval '5 hours 20 minutes'
  and min(last_attempt_utc) = :'r0'::timestamptz + interval '5 hours 35 minutes' and min(n_points) = 2 from public.vf_runs where model_id = 1 and run_utc = :'r0'::timestamptz)
  then 'ok   one run row; retrieval time = first stored series; attempts tracked; n_points from stored rows' else 'FAIL: run header' end;
-- [2ος έλεγχος P0.1] αποτυχημένες προσπάθειες χωρίς σειρές και μετά επιτυχία από το Forecast API: ΟΧΙ exact, ΟΧΙ η ώρα της αποτυχίας
select :'r0'::timestamptz + interval '6 hours' as r1 \gset
select pg_temp.run(1, :'r1', :'r1'::timestamptz + interval '6 hours 19 minutes', '[]') as f1 \gset
select case when (:'f1'::jsonb->>'status') = 'failed' and (:'f1'::jsonb->>'ident') is null and (select ident is null and retrieved_utc is null from public.vf_runs where run_utc = :'r1')
  then 'ok   a failed attempt has no identity and no retrieval time; a run with no series is never ok' else 'FAIL: failed attempt ' || :'f1' end;
select pg_temp.run(1, :'r1', :'r1'::timestamptz + interval '7 hours 19 minutes', jsonb_build_array(pg_temp.s(1, 1, '[10,11]', 'f', :'r1'::timestamptz + interval '7 hours 19 minutes', :'r1'),
  pg_temp.s(2, 1, '[12,13]', 'f', :'r1'::timestamptz + interval '7 hours 19 minutes', :'r1'))) as f2 \gset
select case when (:'f2'::jsonb->>'status') = 'ok' and (select ident = 'estimated' and retrieved_utc = :'r1'::timestamptz + interval '7 hours 19 minutes' and first_attempt_utc = :'r1'::timestamptz + interval '6 hours 19 minutes'
  from public.vf_runs where run_utc = :'r1') then 'ok   fallback after failed Single Runs attempts is stored as estimated, with the time of the first SUCCESSFUL retrieval' else 'FAIL: fallback identity ' || :'f2' end;
-- στιγμιότυπο προϊόντος
select pg_temp.run(2, :'r0', now(), jsonb_build_array(pg_temp.s(1, 1, '[1,2]', 'f', now(), :'r0'), pg_temp.s(2, 1, '[1,2]', 'f', now(), :'r0')), '[]', true) as pr \gset
select case when (:'pr'::jsonb->>'ident') = 'product' and (:'pr'::jsonb->>'status') = 'ok' then 'ok   a product snapshot is stored as product' else 'FAIL: product ' || :'pr' end;
-- πίεση χωρίς ταχύτητα ανέμου ΔΕΝ είναι πλήρες
select pg_temp.run(1, :'r0'::timestamptz + interval '12 hours', now(), jsonb_build_array(pg_temp.s(1, 4, '[10262]', 's', now(), :'r0'::timestamptz + interval '12 hours'), pg_temp.s(2, 4, '[10262]', 's', now(), :'r0'::timestamptz + interval '12 hours'))) as c \gset
select case when (:'c'::jsonb->>'status') = 'failed' and (:'c'::jsonb->>'n') = '0' then 'ok   pressure without wind speed is not a complete wind forecast' else 'FAIL: required variable ' || :'c' end;
-- [2ος έλεγχος P1.1] μία μόνο ώρα από 169 ΔΕΝ είναι πλήρης πρόγνωση· 90% είναι
select pg_temp.run(1, :'r0'::timestamptz + interval '18 hours', now(), jsonb_build_array(pg_temp.s(1, 1, '[50]', 's', now(), :'r0'::timestamptz + interval '18 hours', 169), pg_temp.s(2, 1, '[50]', 's', now(), :'r0'::timestamptz + interval '18 hours', 169))) as h1 \gset
select case when (:'h1'::jsonb->>'status') = 'failed' and (:'h1'::jsonb->>'n') = '0' and (select count(*) = 2 from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.run_utc = :'r0'::timestamptz + interval '18 hours')
  then 'ok   a 169-hour forecast with a single valid hour is stored but is not complete' else 'FAIL: one-hour series ' || :'h1' end;
select pg_temp.run(1, :'r0'::timestamptz + interval '24 hours', now(), jsonb_build_array(pg_temp.s(1, 1, '[1,2,3,4,5,6,7,8,9]', 's', now(), :'r0'::timestamptz + interval '24 hours', 10), pg_temp.s(2, 1, '[1,2,3,4,5,6,7,8]', 's', now(), :'r0'::timestamptz + interval '24 hours', 10))) as h2 \gset
select case when (:'h2'::jsonb->>'status') = 'partial' and (:'h2'::jsonb->>'n') = '1' then 'ok   a point is complete from 90% of the expected hours' else 'FAIL: coverage threshold ' || :'h2' end;
-- [3ος έλεγχος P0.1] ελλιπής πρώτη λήψη ΔΕΝ μένει ελλιπής για πάντα: πληρέστερη μεταγενέστερη λήψη = νέα έκδοση, η πρώτη μένει αυτούσια
select (select jsonb_agg(g) from generate_series(1, 169) g) as full169 \gset
select pg_temp.run(1, :'r0'::timestamptz + interval '18 hours', now() + interval '15 minutes', jsonb_build_array(pg_temp.s(1, 1, :'full169', 's', now() + interval '15 minutes', :'r0'::timestamptz + interval '18 hours', 169),
  pg_temp.s(2, 1, :'full169', 'f', now() + interval '15 minutes', :'r0'::timestamptz + interval '18 hours', 169))) as v2 \gset
select case when (:'v2'::jsonb->>'status') = 'ok' and (:'v2'::jsonb->>'n') = '2' and (:'v2'::jsonb->>'inserted') = '2' and (:'v2'::jsonb->>'ident') = 'mixed'
  then 'ok   a fuller later retrieval repairs a series that was first stored incomplete' else 'FAIL: fuller retrieval ' || :'v2' end;
select case when (select count(*) = 4 and count(*) filter (where ver = 1 and vals = array[50]::smallint[] and n_valid = 1 and api = 's') = 2 and count(*) filter (where ver = 2 and n_valid = 169 and f.retrieved_utc > now()) = 2
  from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.run_utc = :'r0'::timestamptz + interval '18 hours')
  then 'ok   the first version is kept untouched; the fuller one is stored beside it as version 2 with its own retrieval time' else 'FAIL: versions' end;
select pg_temp.run(1, :'r0'::timestamptz + interval '18 hours', now() + interval '30 minutes', jsonb_build_array(pg_temp.s(1, 1, '[7,7,7]', 's', now() + interval '30 minutes', :'r0'::timestamptz + interval '18 hours', 169),
  pg_temp.s(2, 1, :'full169', 's', now() + interval '30 minutes', :'r0'::timestamptz + interval '18 hours', 169))) as v3 \gset
select case when (:'v3'::jsonb->>'inserted') = '0' and (:'v3'::jsonb->>'status') = 'ok' then 'ok   a retrieval that is not fuller than what is stored adds nothing' else 'FAIL: not fuller ' || :'v3' end;
do $$ declare rid bigint; begin select id into rid from public.vf_runs limit 1;
  begin insert into public.vf_fc (run_id, point_id, var, ver, t0, vals, n_valid, n_exp, api, retrieved_utc) values (rid, 1, 3, 9, now(), array[50]::smallint[], 169, 169, 's', now()); raise notice 'FAIL: n_valid that disagrees with the values accepted';
  exception when check_violation then raise notice 'ok   n_valid must match the values actually stored'; end; end $$;
-- [4ος έλεγχος P0.1] δύο λήψεις με ίδιο πλήθος τιμών αλλά ΔΙΑΦΟΡΕΤΙΚΕΣ ώρες κρατιούνται και οι δύο· λήψη χωρίς καμία νέα ώρα δεν γράφεται
select :'r0'::timestamptz + interval '30 hours' as r30 \gset
select pg_temp.run(1, :'r30', now(), jsonb_build_array(pg_temp.s(1, 1, '[10,20,null,null]', 's', now(), :'r30'))) as c1 \gset
select pg_temp.run(1, :'r30', now() + interval '15 minutes', jsonb_build_array(pg_temp.s(1, 1, '[null,null,30,40]', 's', now() + interval '15 minutes', :'r30'))) as c2 \gset
select pg_temp.run(1, :'r30', now() + interval '30 minutes', jsonb_build_array(pg_temp.s(1, 1, '[null,20,null,40]', 's', now() + interval '30 minutes', :'r30'))) as c3 \gset
select case when (:'c2'::jsonb->>'inserted') = '1' and (:'c3'::jsonb->>'inserted') = '0'
  and (select count(*) = 2 and bool_or(ver = 1 and vals = array[10, 20, null, null]::smallint[]) and bool_or(ver = 2 and vals = array[null, null, 30, 40]::smallint[])
    from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.run_utc = :'r30')
  then 'ok   two retrievals with different gaps are both kept; one that brings no new hour is not stored' else 'FAIL: complementary versions ' || :'c2' || :'c3' end;
-- ίδια ώρα ισχύος με άλλο βήμα (ανά 2 ώρες: 00, 02) δεν είναι «νέα ώρα»· η 04 είναι
select pg_temp.run(1, :'r30', now() + interval '45 minutes', jsonb_build_array(jsonb_set(pg_temp.s(1, 1, '[11,31]', 's', now() + interval '45 minutes', :'r30'), '{step_min}', '120'))) as c4 \gset
select pg_temp.run(1, :'r30', now() + interval '60 minutes', jsonb_build_array(jsonb_set(pg_temp.s(1, 1, '[11,31,51]', 's', now() + interval '60 minutes', :'r30'), '{step_min}', '120'))) as c5 \gset
select case when (:'c4'::jsonb->>'inserted') = '0' and (:'c5'::jsonb->>'inserted') = '1' then 'ok   new hours are compared by real valid time, also across different steps' else 'FAIL: valid-time comparison ' || :'c4' || :'c5' end;
-- [2ος έλεγχος P0.3] «χωρίς κάλυψη» μετρά ΜΟΝΟ όταν το δηλώνει ρητά ο συλλέκτης· αλλιώς το σημείο λείπει
select pg_temp.run(3, :'r0', now(), jsonb_build_array(pg_temp.s(1, 10, '[10]', 'f', now(), :'r0')), '[]', false, 10) as n1 \gset
select case when (:'n1'::jsonb->>'status') = 'partial' then 'ok   a point with no data is missing unless declared as no coverage' else 'FAIL: missing point ' || :'n1' end;
select pg_temp.run(3, :'r0', now(), '[]', '[2]', false, 10) as n2 \gset
select case when (:'n2'::jsonb->>'status') = 'ok' and (:'n2'::jsonb->>'nocover') = '1' then 'ok   a declared no-coverage point counts as complete' else 'FAIL: nocover ' || :'n2' end;
select pg_temp.run(3, :'r0'::timestamptz + interval '6 hours', now(), '[]', '[1,2]', false, 10) as n3 \gset
select case when (:'n3'::jsonb->>'status') = 'failed' then 'ok   no-coverage points alone never make a run ok' else 'FAIL: all nocover ' || :'n3' end;
-- αν μία σειρά είναι άκυρη, ΟΛΗ η εγγραφή αναιρείται (ούτε κεφαλίδα)· μεταβλητή κύματος σε μοντέλο ανέμου απορρίπτεται
do $$ declare r0 timestamptz := date_trunc('hour', now()) + interval '40 hours'; begin
  begin perform pg_temp.run(1, r0, now(), jsonb_build_array(pg_temp.s(1, 1, '[1]', 's', now(), r0), pg_temp.s(1, 9, '[1]', 's', now(), r0)));
    raise notice 'FAIL: var 9 accepted';
  exception when check_violation then
    if exists (select 1 from public.vf_runs where run_utc = r0) then raise notice 'FAIL: header left behind after a failed store';
    else raise notice 'ok   a failed store leaves nothing behind (one transaction) and unknown variables are rejected'; end if; end;
  begin perform pg_temp.run(1, r0, now(), jsonb_build_array(pg_temp.s(1, 10, '[1]', 's', now(), r0))); raise notice 'FAIL: wave variable in a wind model accepted';
  exception when check_violation then raise notice 'ok   a wave variable cannot be stored under a wind model'; end;
  begin insert into public.vf_runs (model_id, run_utc, available_utc, first_attempt_utc, last_attempt_utc, collector) values (1, r0, r0 - interval '1 hour', now(), now(), 'vf5'); raise notice 'FAIL: available before run accepted';
  exception when check_violation then raise notice 'ok   available_utc before run_utc is rejected'; end;
  begin insert into public.vf_runs (model_id, run_utc, first_attempt_utc, last_attempt_utc, collector, status) values (1, r0, now(), now(), 'vf5', 'ok'); raise notice 'FAIL: ok without identity accepted';
  exception when check_violation then raise notice 'ok   a run cannot be ok without identity and retrieval time'; end;
end $$;
-- μετρήσεις: [P1.2] η πρώτη παραλαβή μένει· COR αντικαθιστά, παλαιότερο κανονικό ΔΕΝ σβήνει το COR· [P1.3] ανά αισθητήρα· ριπή NULL
create or replace function pg_temp.o(st text, t timestamptz, src text, sensor text, ws int, raw text, cor boolean, at timestamptz) returns jsonb language sql as
$$ select jsonb_build_object('station', st, 't', t, 'src', src, 'sensor', sensor, 'rtype', src, 'ws', ws, 'wd', 60, 'wg', null, 'pres', 10262, 'pres_type', 'qnh', 'raw', raw, 'is_cor', cor, 'retrieved_utc', at) $$;
select public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(pg_temp.o('LCLK', :'r0', 'METAR', '', 30, 'METAR LCLK 06003KT', false, :'r0'::timestamptz + interval '5 minutes'),
  pg_temp.o('LCLK', :'r0', 'DoM', 'RUNWAY 22', 75, null, false, :'r0'::timestamptz + interval '5 minutes'), pg_temp.o('LCLK', :'r0', 'DoM', 'RUNWAY 04', 60, null, false, :'r0'::timestamptz + interval '5 minutes')))) as o1 \gset
select case when (:'o1'::jsonb->>'inserted') = '3' and (select count(*) = 3 and bool_and(wg is null) from public.vf_obs) then 'ok   one row per station / time / source / sensor; no gust stays NULL' else 'FAIL: obs insert ' || :'o1' end;
select public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(pg_temp.o('LCLK', :'r0', 'METAR', '', 100, 'METAR COR LCLK 06010KT', true, :'r0'::timestamptz + interval '15 minutes')))) as o2 \gset
select public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(pg_temp.o('LCLK', :'r0', 'METAR', '', 30, 'METAR LCLK 06003KT', false, :'r0'::timestamptz + interval '25 minutes')))) as o3 \gset
select case when (:'o2'::jsonb->>'corrected') = '1' and (:'o3'::jsonb->>'inserted') = '0' and (:'o3'::jsonb->>'corrected') = '0'
  and (select ws = 100 and is_cor and retrieved_utc = :'r0'::timestamptz + interval '5 minutes' and updated_utc = :'r0'::timestamptz + interval '15 minutes' from public.vf_obs where src = 'METAR')
  then 'ok   a correction replaces the original; an older plain report never replaces the correction; first receipt time is kept' else 'FAIL: COR rule ' || :'o2' || :'o3' end;
-- [3ος έλεγχος P0.2] θέση σταθμού: αποφασίζεται ΠΡΙΝ από την εγγραφή της μέτρησης και γράφεται μόνιμα πάνω της (loc)
create or replace function pg_temp.st(lat numeric) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('code', 'LCLK', 'src', 'METAR', 'name', 'Larnaca', 'lat', lat, 'lon', 33.62, 'elev', 2)) $$;
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st(34.87), 'rows', jsonb_build_array(pg_temp.o('LCLK', :'r0'::timestamptz + interval '1 hour', 'METAR', '', 40, 'METAR LCLK A', false, now())))) as m1 \gset
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st(34.90), 'rows', jsonb_build_array(pg_temp.o('LCLK', :'r0'::timestamptz + interval '2 hours', 'METAR', '', 41, 'METAR LCLK B', false, now())))) as m2 \gset
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st(34.8705), 'rows', jsonb_build_array(pg_temp.o('LCLK', :'r0'::timestamptz + interval '3 hours', 'METAR', '', 42, 'METAR LCLK C', false, now())))) as m3 \gset
select case when (:'m1'::jsonb->'moved') = '[]'::jsonb and (:'m2'::jsonb->'moved') = '["LCLK|METAR"]'::jsonb and (:'m3'::jsonb->'moved') = '[]'::jsonb
  and (select array_agg(loc order by t) = array[1, 2, 1]::smallint[] from public.vf_obs where src = 'METAR' and raw like 'METAR LCLK _')
  then 'ok   an observation taken while the station reports another position keeps that position version for good' else 'FAIL: station move ' || :'m1' || :'m2' || :'m3' end;
select case when (select count(*) = 2 and min(lat) filter (where loc = 1) = 34.87 and min(lat) filter (where loc = 2) = 34.90 from public.vf_stations where code = 'LCLK' and src = 'METAR')
  then 'ok   the first position is never overwritten; a new position is a new version' else 'FAIL: station versions' end;
-- [4ος έλεγχος P1.1] διορθωμένο δελτίο (COR) ΧΩΡΙΣ συντεταγμένες διορθώνει την τιμή και κρατά τη θέση της μέτρησης
select public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(pg_temp.o('LCLK', :'r0'::timestamptz + interval '1 hour', 'METAR', '', 63, 'METAR COR LCLK A', true, now())))) as m4 \gset
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st(34.90), 'rows', jsonb_build_array(pg_temp.o('LCLK', :'r0'::timestamptz + interval '3 hours', 'METAR', '', 64, 'METAR COR LCLK C', true, now())))) as m5 \gset
select case when (:'m4'::jsonb->>'corrected') = '1' and (select ws = 63 and loc = 1 and is_cor from public.vf_obs where src = 'METAR' and t = :'r0'::timestamptz + interval '1 hour')
  and (select ws = 64 and loc = 2 from public.vf_obs where src = 'METAR' and t = :'r0'::timestamptz + interval '3 hours')
  then 'ok   a correction without coordinates keeps the position version; one with coordinates uses its own' else 'FAIL: COR position ' || :'m4' || :'m5' end;
select case when (select bool_and(loc is null) from public.vf_obs where t = :'r0'::timestamptz) then 'ok   an observation whose provider gave no position has no position version' else 'FAIL: loc without position' end;
do $$ begin begin insert into public.vf_obs (station, t, src, ws) values ('X', now(), 'DoM', -9990); raise notice 'FAIL: negative wind accepted';
  exception when check_violation then raise notice 'ok   negative wind speed is rejected'; end; end $$;
select case when (select count(*) = 6 from pg_tables where schemaname = 'public' and tablename like 'vf\_%' and rowsecurity) then 'ok   all six vf tables have RLS on' else 'FAIL: RLS' end;
select case when (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename like 'vf\_%') then 'ok   no policies: server only' else 'FAIL: policies' end;
select case when not has_table_privilege('anon', 'public.vf_fc', 'select') and not has_table_privilege('authenticated', 'public.vf_obs', 'select')
  and not has_function_privilege('anon', 'public.vf_db_mb()', 'execute') and not has_function_privilege('authenticated', 'public.vf_store_run(jsonb)', 'execute') and not has_function_privilege('anon', 'public.vf_store_obs(jsonb)', 'execute')
  then 'ok   anon and signed-in users cannot read or call anything' else 'FAIL: grants' end;
select case when has_table_privilege('service_role', 'public.vf_fc', 'insert') and has_table_privilege('service_role', 'public.vf_obs', 'update') and has_table_privilege('service_role', 'public.vf_runs', 'select')
  and has_function_privilege('service_role', 'public.vf_store_run(jsonb)', 'execute') and has_function_privilege('service_role', 'public.vf_store_obs(jsonb)', 'execute') and has_function_privilege('service_role', 'public.vf_db_mb()', 'execute')
  then 'ok   service_role has explicit rights (not from platform defaults)' else 'FAIL: service_role grants' end;
set role service_role;
select case when public.vf_db_mb() > 0 and (select count(*) from public.vf_runs) >= 1 then 'ok   service_role can really read and call' else 'FAIL: service_role use' end;
reset role;
select case when to_regprocedure('public.vf_clean()') is null then 'ok   nothing deletes verification data automatically' else 'FAIL: vf_clean exists' end;
