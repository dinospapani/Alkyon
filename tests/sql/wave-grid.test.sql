-- m-wave-grid (vf7): είδος σημείου «grid», ψευδο-μοντέλα με parent_id, run πλέγματος με «χωρίς κάλυψη». Τυπώνει «ok …» ή «FAIL …».
-- Τρέχει μετά τα sql/2026-12-20-wave-verif.sql, …-p2.sql και sql/2026-12-21-wave-grid.sql. Όλες οι ώρες σχετικές με το now().
select date_trunc('hour', now()) - interval '8 hours' as g0 \gset
select case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vf_models' and column_name = 'parent_id')
  then 'ok   grid adds vf_models.parent_id' else 'FAIL: parent_id' end;
insert into public.vf_models (id, code, kind, mode) values (93, 'ecmwf_wam025', 'wave', 'est') on conflict do nothing;
insert into public.vf_models (id, code, kind, mode, parent_id) values (193, 'ecmwf_wam025@grid', 'wave', 'est', (select id from public.vf_models where code = 'ecmwf_wam025')) on conflict do nothing;
insert into public.vf_points (id, code, name, lat, lon, kind, wave) values (1000, 'G3350N3100E', 'grid a', 33.5, 31, 'grid', true), (1001, 'G3350N3125E', 'grid b', 33.5, 31.25, 'grid', true), (1002, 'G3350N3150E', 'grid c', 33.5, 31.5, 'grid', true) on conflict do nothing;
select case when (select count(*) from public.vf_points where kind = 'grid') = 3 and (select parent_id is not null from public.vf_models where id = 193)
  then 'ok   grid points and a pseudo-model with a parent are accepted' else 'FAIL: grid rows' end;
do $$ begin
  begin insert into public.vf_points (id, code, name, lat, lon, kind) values (1999, 'BAD', 'bad', 34, 32, 'lake'); raise notice 'FAIL: unknown point kind accepted';
  exception when check_violation then raise notice 'ok   unknown point kind is still refused'; end;
  begin insert into public.vf_models (id, code, kind, mode, parent_id) values (194, 'orphan@grid', 'wave', 'est', 9999); raise notice 'FAIL: parent that does not exist accepted';
  exception when foreign_key_violation then raise notice 'ok   a pseudo-model needs an existing parent'; end;
end $$;
-- run πλέγματος: 2 κόμβοι με τιμές, 1 δηλωμένος «χωρίς κάλυψη» (ξηρά) → ok· οι τιμές γράφονται στο ψευδο-μοντέλο, όχι στο γονικό
select public.vf_store_run(jsonb_build_object('model_id', 193, 'run_utc', :'g0'::timestamptz, 'available_utc', :'g0'::timestamptz + interval '5 hours', 'attempt_utc', :'g0'::timestamptz + interval '6 hours',
  'product', false, 'collector', 'vf7', 'data_end_utc', :'g0'::timestamptz + interval '3 hours', 'expected', 3, 'req_var', 10, 'nocover', jsonb_build_array(1002), 'info', jsonb_build_object('tries', 1),
  'rows', jsonb_build_array(
    jsonb_build_object('point_id', 1000, 'var', 10, 't0', :'g0'::timestamptz, 'step_min', 60, 'vals', jsonb_build_array(50, 55, 60), 'n_valid', 3, 'n_exp', 3, 'cell_lat', 33.5, 'cell_lon', 31, 'cell_sel', 'sea', 'api', 'f', 'retrieved_utc', :'g0'::timestamptz + interval '6 hours'),
    jsonb_build_object('point_id', 1001, 'var', 10, 't0', :'g0'::timestamptz, 'step_min', 60, 'vals', jsonb_build_array(40, 45, 50), 'n_valid', 3, 'n_exp', 3, 'cell_lat', 33.5, 'cell_lon', 31.25, 'cell_sel', 'sea', 'api', 'f', 'retrieved_utc', :'g0'::timestamptz + interval '6 hours')))) as gr \gset
select case when (:'gr'::jsonb->>'status') = 'ok' and (:'gr'::jsonb->>'n') = '2' and (:'gr'::jsonb->>'nocover') = '1' and (:'gr'::jsonb->>'ident') = 'estimated'
  and (select count(*) from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.model_id = 193) = 2 and not exists (select 1 from public.vf_runs where model_id = 93)
  then 'ok   a grid run is complete with a declared dry node, stored under the pseudo-model only' else 'FAIL: grid run ' || :'gr' end;
-- χωρίς δήλωση «χωρίς κάλυψη» το ίδιο run μένει ελλιπές (ο συλλέκτης αφαιρεί τη δήλωση όταν λίγοι κόμβοι δώσουν τιμή)
select public.vf_store_run(jsonb_build_object('model_id', 193, 'run_utc', :'g0'::timestamptz + interval '6 hours', 'available_utc', :'g0'::timestamptz + interval '11 hours', 'attempt_utc', :'g0'::timestamptz + interval '12 hours',
  'product', false, 'collector', 'vf7', 'data_end_utc', :'g0'::timestamptz + interval '9 hours', 'expected', 3, 'req_var', 10, 'nocover', '[]'::jsonb, 'info', jsonb_build_object('tries', 1),
  'rows', jsonb_build_array(
    jsonb_build_object('point_id', 1000, 'var', 10, 't0', :'g0'::timestamptz + interval '6 hours', 'step_min', 60, 'vals', jsonb_build_array(50, 55, 60), 'n_valid', 3, 'n_exp', 3, 'cell_lat', 33.5, 'cell_lon', 31, 'cell_sel', 'sea', 'api', 'f', 'retrieved_utc', :'g0'::timestamptz + interval '12 hours')))) as gp \gset
select case when (:'gp'::jsonb->>'status') = 'partial' then 'ok   without the dry-node declaration the grid run stays partial' else 'FAIL: grid partial ' || :'gp' end;
-- [γ3] ανάκτηση: οι κόμβοι που έχουν ήδη αποθηκευμένη τιμή για το ψευδο-μοντέλο (όχι ο «χωρίς κάλυψη»)· μόνο ο service_role την καλεί
select case when public.vf_grid_wet(193::smallint) = '[1000, 1001]'::jsonb and public.vf_grid_wet(93::smallint) = '[]'::jsonb
  then 'ok   vf_grid_wet returns the grid nodes that already have a stored value' else 'FAIL: vf_grid_wet ' || public.vf_grid_wet(193::smallint)::text end;
select case when not has_function_privilege('anon', 'public.vf_grid_wet(smallint)', 'execute') and not has_function_privilege('authenticated', 'public.vf_grid_wet(smallint)', 'execute')
  and has_function_privilege('service_role', 'public.vf_grid_wet(smallint)', 'execute') then 'ok   vf_grid_wet is for the service role only' else 'FAIL: vf_grid_wet grants' end;
-- [γ4] χωρίς όριο στα runs: κόμβος με τιμή ΜΟΝΟ σε run παλαιότερο από 41 νεότερα εξακολουθεί να επιστρέφεται
-- από 0 και όχι από 1: πρέπει να υπάρχει πάντα run με σημερινή μέρα UTC, το θέλει το vf-archive.test.py (αλλιώς κόκκινο 00:00–01:00 UTC)
insert into public.vf_models (id, code, kind, mode, parent_id) values (195, 'old@grid', 'wave', 'est', 93) on conflict do nothing;
insert into public.vf_runs (model_id, run_utc, first_attempt_utc, last_attempt_utc, collector, status)
  select 195, date_trunc('hour', now()) - (g || ' hours')::interval, now(), now(), 'vf7', 'failed' from generate_series(0, 41) g;
insert into public.vf_fc (run_id, point_id, var, t0, step_min, vals, n_valid, n_exp, api, retrieved_utc)
  select id, 1001, 10, run_utc, 60, array[50]::smallint[], 1, 1, 'f', now() from public.vf_runs where model_id = 195 order by run_utc asc limit 1;
select case when public.vf_grid_wet(195::smallint) = '[1001]'::jsonb then 'ok   vf_grid_wet has no run limit (a value in the oldest of 42 runs is found)' else 'FAIL: vf_grid_wet old ' || public.vf_grid_wet(195::smallint)::text end;
