-- m-wave-1b: πίνακες επαλήθευσης (vf_*). Τυπώνει «ok …» ή «FAIL …».
insert into public.vf_points (id, code, name, lat, lon, kind) values (1, 'LCLK', 'Larnaca', 34.87, 33.62, 'station') on conflict do nothing;
insert into public.vf_models (id, code, kind) values (1, 'ecmwf_ifs025', 'wind') on conflict do nothing;
insert into public.vf_runs (model_id, run_utc) values (1, '2026-12-20T06:00Z') on conflict do nothing;
do $$ begin
  begin insert into public.vf_runs (model_id, run_utc) values (1, '2026-12-20T06:00Z'); raise notice 'FAIL: same run twice';
  exception when unique_violation then raise notice 'ok   the same run of a model cannot be stored twice'; end;
  begin insert into public.vf_runs (model_id, run_utc, status) values (1, '2026-12-20T12:00Z', 'maybe'); raise notice 'FAIL: bad status';
  exception when check_violation then raise notice 'ok   run status is checked'; end;
end $$;
insert into public.vf_fc (run_id, point_id, var, t0, step_min, vals)
  select id, 1, 1, run_utc, 60, array[50, null, 70]::smallint[] from public.vf_runs where run_utc = '2026-12-20T06:00Z' on conflict do nothing;
select case when (select vals[2] is null and vals[3] = 70 from public.vf_fc limit 1) then 'ok   missing values stay NULL inside a series' else 'FAIL: null in series' end;
select case when (select t0 + (2 * step_min) * interval '1 minute' = '2026-12-20T08:00Z' from public.vf_fc limit 1) then 'ok   valid time = t0 + i × step' else 'FAIL: valid time' end;
insert into public.vf_obs (station, t, src, ws) values ('LCLK', '2026-12-20T07:00Z', 'METAR', 80), ('LCLK', '2026-12-20T07:00Z', 'DoM', 75) on conflict do nothing;
insert into public.vf_obs (station, t, src, ws) values ('LCLK', '2026-12-20T07:00Z', 'METAR', 99) on conflict do nothing;
select case when (select count(*) = 2 and max(ws) = 80 from public.vf_obs) then 'ok   a station reading is stored once per source' else 'FAIL: obs duplicates' end;
select case when (select count(*) = 6 from pg_tables where schemaname = 'public' and tablename like 'vf\_%' and rowsecurity) then 'ok   all six vf tables have RLS on' else 'FAIL: RLS' end;
select case when (select count(*) = 0 from pg_policies where schemaname = 'public' and tablename like 'vf\_%') then 'ok   no policies: server only' else 'FAIL: policies' end;
select case when not has_table_privilege('anon', 'public.vf_fc', 'select') and not has_table_privilege('authenticated', 'public.vf_obs', 'select')
  and not has_function_privilege('anon', 'public.vf_db_mb()', 'execute') and not has_function_privilege('authenticated', 'public.vf_clean()', 'execute')
  then 'ok   anon and signed-in users cannot read or call anything' else 'FAIL: grants' end;
select case when public.vf_db_mb() > 0 then 'ok   vf_db_mb returns the database size' else 'FAIL: vf_db_mb' end;
-- καθάρισμα: παλιό run 06 UTC φεύγει (και οι σειρές του), παλιό 12 UTC μένει, πρόσφατο μένει
insert into public.vf_runs (model_id, run_utc) values (1, date_trunc('day', now() at time zone 'UTC' - interval '100 days') at time zone 'UTC' + interval '6 hours'),
  (1, date_trunc('day', now() at time zone 'UTC' - interval '100 days') at time zone 'UTC' + interval '12 hours') on conflict do nothing;
insert into public.vf_fc (run_id, point_id, var, t0, vals) select id, 1, 2, run_utc, array[1]::smallint[] from public.vf_runs where run_utc < now() - interval '95 days' on conflict do nothing;
select public.vf_clean() \gset
select case when (select count(*) from public.vf_runs where run_utc < now() - interval '95 days') = 1
  and (select count(*) from public.vf_fc f join public.vf_runs r on r.id = f.run_id where r.run_utc < now() - interval '95 days') = 1
  and (select count(*) from public.vf_runs where run_utc = '2026-12-20T06:00Z') = 1
  then 'ok   vf_clean keeps 00/12 UTC runs after 90 days and removes the rest with their series' else 'FAIL: vf_clean' end;
