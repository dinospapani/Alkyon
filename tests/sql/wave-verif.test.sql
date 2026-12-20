-- m-wave-1b (vf2): πίνακες επαλήθευσης (vf_*) και η RPC vf_store_run. Τυπώνει «ok …» ή «FAIL …». Όλες οι ημερομηνίες είναι σχετικές με το now().
select date_trunc('hour', now()) - interval '6 hours' as r0 \gset
insert into public.vf_points (id, code, name, lat, lon, kind) values (1, 'LCLK', 'Larnaca', 34.87, 33.62, 'station'), (2, 'SEA', 'Sea', 34.7, 32.3, 'sea') on conflict do nothing;
insert into public.vf_models (id, code, kind, mode) values (1, 'ecmwf_ifs025', 'wind', 'run') on conflict do nothing;
-- 1η προσπάθεια: μόνο το σημείο 1 (ταχύτητα + πίεση), περιμένουμε 2 σημεία → partial
select public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', :'r0'::timestamptz, 'available_utc', :'r0'::timestamptz + interval '5 hours',
  'retrieved_utc', :'r0'::timestamptz + interval '5 hours 20 minutes', 'ident', 'exact', 'collector', 'vf2', 'expected', 2, 'req_var', 1, 'nodata', '[]'::jsonb, 'info', '{"tries":1}'::jsonb,
  'rows', jsonb_build_array(
    jsonb_build_object('point_id', 1, 'var', 1, 't0', :'r0'::timestamptz, 'step_min', 60, 'vals', '[50,null,70]'::jsonb, 'cell_lat', 34.85, 'cell_lon', 33.6, 'cell_sel', 'land', 'api', 's', 'retrieved_utc', :'r0'::timestamptz + interval '5 hours 20 minutes'),
    jsonb_build_object('point_id', 1, 'var', 4, 't0', :'r0'::timestamptz, 'step_min', 60, 'vals', '[10262]'::jsonb, 'cell_sel', 'land', 'api', 's', 'retrieved_utc', :'r0'::timestamptz + interval '5 hours 20 minutes')))) as a \gset
select case when (:'a'::jsonb->>'status') = 'partial' and (:'a'::jsonb->>'n') = '1' and (:'a'::jsonb->>'inserted') = '2' then 'ok   first attempt with one of two points is partial' else 'FAIL: first attempt ' || :'a' end;
select case when (select vals[2] is null and vals[3] = 70 and vals[1] = 50 from public.vf_fc where var = 1 and point_id = 1) then 'ok   missing values stay NULL inside a series' else 'FAIL: null in series' end;
select case when (select t0 + (2 * step_min) * interval '1 minute' = :'r0'::timestamptz + interval '2 hours' from public.vf_fc where var = 1 and point_id = 1) then 'ok   valid time = t0 + i × step' else 'FAIL: valid time' end;
-- 2η προσπάθεια: φέρνει το σημείο 2 και ΔΙΑΦΟΡΕΤΙΚΕΣ τιμές για το σημείο 1 → συμπληρώνει μόνο ό,τι λείπει, η πρώτη λήψη μένει
select public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', :'r0'::timestamptz, 'available_utc', :'r0'::timestamptz + interval '5 hours',
  'retrieved_utc', :'r0'::timestamptz + interval '5 hours 35 minutes', 'ident', 'estimated', 'collector', 'vf2', 'expected', 2, 'req_var', 1, 'nodata', '[]'::jsonb, 'info', '{"tries":2}'::jsonb,
  'rows', jsonb_build_array(
    jsonb_build_object('point_id', 1, 'var', 1, 't0', :'r0'::timestamptz, 'step_min', 60, 'vals', '[99,99,99]'::jsonb, 'cell_sel', 'land', 'api', 'f', 'retrieved_utc', :'r0'::timestamptz + interval '5 hours 35 minutes'),
    jsonb_build_object('point_id', 2, 'var', 1, 't0', :'r0'::timestamptz, 'step_min', 60, 'vals', '[30,31]'::jsonb, 'cell_sel', 'sea', 'api', 'f', 'retrieved_utc', :'r0'::timestamptz + interval '5 hours 35 minutes')))) as b \gset
select case when (:'b'::jsonb->>'status') = 'ok' and (:'b'::jsonb->>'n') = '2' and (:'b'::jsonb->>'inserted') = '1' then 'ok   retry fills only what was missing and the run becomes ok' else 'FAIL: retry ' || :'b' end;
select case when (select vals[1] = 50 and api = 's' from public.vf_fc where var = 1 and point_id = 1) and (select api = 'f' and retrieved_utc = :'r0'::timestamptz + interval '5 hours 35 minutes' from public.vf_fc where point_id = 2)
  then 'ok   first valid retrieval is kept; each series has its own retrieval time' else 'FAIL: mixed retrievals' end;
select case when (select count(*) = 1 and min(ident) = 'exact' and min(retrieved_utc) = :'r0'::timestamptz + interval '5 hours 20 minutes' and min(last_attempt_utc) = :'r0'::timestamptz + interval '5 hours 35 minutes'
  and (min(info->>'tries')) = '2' and min(n_points) = 2 from public.vf_runs where model_id = 1 and run_utc = :'r0'::timestamptz)
  then 'ok   one run row: first retrieval and identity kept, last attempt and tries updated, n_points from stored rows' else 'FAIL: run header' end;
-- πίεση χωρίς ταχύτητα ανέμου ΔΕΝ είναι πλήρες· κανένα «ok» χωρίς σειρές
select public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', :'r0'::timestamptz + interval '6 hours', 'retrieved_utc', now(), 'ident', 'exact', 'collector', 'vf2', 'expected', 2, 'req_var', 1,
  'rows', jsonb_build_array(jsonb_build_object('point_id', 1, 'var', 4, 't0', :'r0'::timestamptz + interval '6 hours', 'step_min', 60, 'vals', '[10262]'::jsonb, 'api', 's', 'retrieved_utc', now()),
                            jsonb_build_object('point_id', 2, 'var', 4, 't0', :'r0'::timestamptz + interval '6 hours', 'step_min', 60, 'vals', '[10262]'::jsonb, 'api', 's', 'retrieved_utc', now())))) as c \gset
select case when (:'c'::jsonb->>'status') = 'failed' and (:'c'::jsonb->>'n') = '0' then 'ok   pressure without wind speed is not a complete wind forecast' else 'FAIL: required variable ' || :'c' end;
select public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', :'r0'::timestamptz + interval '12 hours', 'retrieved_utc', now(), 'ident', 'exact', 'collector', 'vf2', 'expected', 2, 'req_var', 1, 'rows', '[]'::jsonb)) as d \gset
select case when (:'d'::jsonb->>'status') = 'failed' then 'ok   a run with no series is never ok' else 'FAIL: empty run ' || :'d' end;
-- σημείο όπου το μοντέλο δεν έχει τιμή (nodata) μετρά στην πληρότητα, αλλά όχι αν δεν υπάρχει ΚΑΜΙΑ σειρά
select public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', :'r0'::timestamptz + interval '18 hours', 'retrieved_utc', now(), 'ident', 'estimated', 'collector', 'vf2', 'expected', 2, 'req_var', 1, 'nodata', '[2]'::jsonb,
  'rows', jsonb_build_array(jsonb_build_object('point_id', 1, 'var', 1, 't0', :'r0'::timestamptz + interval '18 hours', 'step_min', 180, 'vals', '[10]'::jsonb, 'api', 'f', 'retrieved_utc', now())))) as e \gset
select case when (:'e'::jsonb->>'status') = 'ok' and (:'e'::jsonb->>'nodata') = '1' then 'ok   a point the model does not cover counts as complete' else 'FAIL: nodata ' || :'e' end;
select public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', :'r0'::timestamptz + interval '24 hours', 'retrieved_utc', now(), 'ident', 'estimated', 'collector', 'vf2', 'expected', 2, 'req_var', 1, 'nodata', '[1,2]'::jsonb, 'rows', '[]'::jsonb)) as f \gset
select case when (:'f'::jsonb->>'status') = 'failed' then 'ok   all points without data is not ok' else 'FAIL: all nodata ' || :'f' end;
-- αν μία σειρά είναι άκυρη, ΟΛΗ η εγγραφή αναιρείται (ούτε κεφαλίδα)
do $$ declare r0 timestamptz := date_trunc('hour', now()) + interval '40 hours'; begin
  begin perform public.vf_store_run(jsonb_build_object('model_id', 1, 'run_utc', r0, 'retrieved_utc', now(), 'ident', 'exact', 'collector', 'vf2', 'expected', 2, 'req_var', 1,
    'rows', jsonb_build_array(jsonb_build_object('point_id', 1, 'var', 1, 't0', r0, 'step_min', 60, 'vals', '[1]'::jsonb, 'api', 's', 'retrieved_utc', now()),
                              jsonb_build_object('point_id', 1, 'var', 999, 't0', r0, 'step_min', 60, 'vals', '[1]'::jsonb, 'api', 's', 'retrieved_utc', now()))));
    raise notice 'FAIL: var 999 accepted';
  exception when check_violation then
    if exists (select 1 from public.vf_runs where run_utc = r0) then raise notice 'FAIL: header left behind after a failed store';
    else raise notice 'ok   a failed store leaves nothing behind (one transaction) and unknown variables are rejected'; end if; end;
  begin insert into public.vf_runs (model_id, run_utc, available_utc, retrieved_utc, last_attempt_utc, ident, collector) values (1, r0, r0 - interval '1 hour', now(), now(), 'exact', 'vf2'); raise notice 'FAIL: available before run accepted';
  exception when check_violation then raise notice 'ok   available_utc before run_utc is rejected'; end;
  begin insert into public.vf_runs (model_id, run_utc, retrieved_utc, last_attempt_utc, ident, collector, status) values (1, r0, now(), now(), 'exact', 'vf2', 'maybe'); raise notice 'FAIL: bad status';
  exception when check_violation then raise notice 'ok   run status is checked'; end;
end $$;
-- μετρήσεις: μία γραμμή ανά σταθμό/ώρα/πηγή· απουσία ριπής = NULL
insert into public.vf_obs (station, t, src, rtype, ws, wg, pres, pres_type) values ('LCLK', :'r0', 'METAR', 'METAR', 80, null, 10262, 'qnh'), ('LCLK', :'r0', 'DoM', 'DoM', 75, null, 10260, 'msl');
select case when (select count(*) = 2 and bool_and(wg is null) from public.vf_obs) then 'ok   a station reading is one row per source; no gust stays NULL' else 'FAIL: obs' end;
select case when (select count(*) = 6 from pg_tables where schemaname = 'public' and tablename like 'vf\_%' and rowsecurity) then 'ok   all six vf tables have RLS on' else 'FAIL: RLS' end;
select case when (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename like 'vf\_%') then 'ok   no policies: server only' else 'FAIL: policies' end;
select case when not has_table_privilege('anon', 'public.vf_fc', 'select') and not has_table_privilege('authenticated', 'public.vf_obs', 'select')
  and not has_function_privilege('anon', 'public.vf_db_mb()', 'execute') and not has_function_privilege('authenticated', 'public.vf_store_run(jsonb)', 'execute')
  then 'ok   anon and signed-in users cannot read or call anything' else 'FAIL: grants' end;
select case when has_table_privilege('service_role', 'public.vf_fc', 'insert') and has_table_privilege('service_role', 'public.vf_obs', 'update') and has_table_privilege('service_role', 'public.vf_runs', 'select')
  and has_function_privilege('service_role', 'public.vf_store_run(jsonb)', 'execute') and has_function_privilege('service_role', 'public.vf_db_mb()', 'execute')
  then 'ok   service_role has explicit rights (not from platform defaults)' else 'FAIL: service_role grants' end;
set role service_role;
select case when public.vf_db_mb() > 0 and (select count(*) from public.vf_runs) >= 1 then 'ok   service_role can really read and call' else 'FAIL: service_role use' end;
reset role;
select case when to_regprocedure('public.vf_clean()') is null then 'ok   nothing deletes verification data automatically' else 'FAIL: vf_clean exists' end;
