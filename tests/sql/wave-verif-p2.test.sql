-- m-wave-p2 (vf6): νέες στήλες του vf_obs και η νέα vf_store_obs. Τυπώνει «ok …» ή «FAIL …». Όλες οι ώρες είναι σχετικές με το now().
-- Τρέχει πάνω σε καθαρούς πίνακες vf_* (αμέσως μετά το sql/2026-12-20-wave-verif.sql + sql/2026-12-21-wave-verif-p2.sql).
select date_trunc('hour', now()) - interval '6 hours' as r0 \gset
create or replace function pg_temp.o(st text, t timestamptz, src text, sensor text, ws int, wd int, raw text, cor boolean, at timestamptz, rc timestamptz default null) returns jsonb language sql as
$$ select jsonb_strip_nulls(jsonb_build_object('station', st, 't', t, 'src', src, 'sensor', sensor, 'rtype', src, 'ws', ws, 'wd', wd, 'pres', 10262, 'pres_type', 'qnh', 'raw', raw, 'is_cor', cor, 'retrieved_utc', at, 'receipt_utc', rc)) $$;
create or replace function pg_temp.put(variadic r jsonb[]) returns jsonb language sql as $$ select public.vf_store_obs(jsonb_build_object('rows', to_jsonb(r))) $$;
select case when (select count(*) = 4 from information_schema.columns where table_schema = 'public' and table_name = 'vf_obs' and column_name in ('receipt_utc', 'rep', 'cor_n', 'hist'))
  then 'ok   p2 adds four columns to vf_obs' else 'FAIL: p2 columns' end;
-- (α) γραμμή όπως τη στέλνει ο vf5 (χωρίς receipt_utc): γράφεται κανονικά
select pg_temp.put(pg_temp.o('OLD', :'r0', 'DoM', '', 50, 100, null, false, :'r0'::timestamptz + interval '5 minutes')) as a \gset
select case when (:'a'::jsonb->>'inserted') = '1' and (:'a'::jsonb->'by_src'->>'DoM') = '1' and (select receipt_utc is null and rep = 0 and cor_n = 0 and hist is null from public.vf_obs where station = 'OLD')
  then 'ok   a row from the vf5 collector (no receipt time) is stored as before' else 'FAIL: vf5 payload ' || :'a' end;
-- (β) receiptTime
select pg_temp.put(pg_temp.o('LCLK', :'r0', 'METAR', '', 30, 60, 'METAR LCLK A', false, :'r0'::timestamptz + interval '12 minutes', :'r0'::timestamptz + interval '4 minutes')) as b \gset
select case when (select receipt_utc = :'r0'::timestamptz + interval '4 minutes' and retrieved_utc = :'r0'::timestamptz + interval '12 minutes' from public.vf_obs where station = 'LCLK' and src = 'METAR')
  then 'ok   the provider receipt time is stored next to our own retrieval time' else 'FAIL: receipt_utc' end;
-- (γ) rep: συνεχόμενες ίδιες μετρήσεις ανέμου ανά αισθητήρα
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '10 minutes', 'DoM', '', 70, 200, null, false, now()), pg_temp.o('ZYGI', :'r0'::timestamptz + interval '10 minutes', 'DoM', 'RUNWAY 04', 70, 200, null, false, now())) as g1 \gset
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '20 minutes', 'DoM', '', 70, 200, null, false, now())) as g2 \gset
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '30 minutes', 'DoM', '', 70, 200, null, false, now()), pg_temp.o('ZYGI', :'r0'::timestamptz + interval '30 minutes', 'DoM', 'RUNWAY 04', 71, 200, null, false, now())) as g3 \gset
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '40 minutes', 'DoM', '', 70, 210, null, false, now())) as g4 \gset
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '50 minutes', 'DoM', '', 0, null, null, false, now())) as g5 \gset
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '60 minutes', 'DoM', '', 0, null, null, false, now())) as g6 \gset
select case when (select array_agg(rep order by t) = array[0, 1, 2, 0, 0, 1]::smallint[] from public.vf_obs where station = 'ZYGI' and sensor = '')
  and (select array_agg(rep order by t) = array[0, 0]::smallint[] from public.vf_obs where station = 'ZYGI' and sensor = 'RUNWAY 04')
  then 'ok   rep counts consecutive identical wind readings per sensor and resets when speed or direction changes' else 'FAIL: rep ' || (select array_agg(rep order by sensor, t)::text from public.vf_obs where station = 'ZYGI') end;
select case when (select count(*) = 8 from public.vf_obs where station = 'ZYGI') then 'ok   a repeating station is flagged, never dropped' else 'FAIL: rep dropped rows' end;
-- (δ) by_src: νέες γραμμές ανά πηγή· ό,τι έχουμε ήδη δεν μετρά
select pg_temp.put(pg_temp.o('ZYGI', :'r0'::timestamptz + interval '60 minutes', 'DoM', '', 0, null, null, false, now()), pg_temp.o('LCLK', :'r0', 'METAR', '', 30, 60, 'METAR LCLK A', false, now()),
  pg_temp.o('LCPH', :'r0', 'METAR', '', 20, 10, 'METAR LCPH A', false, now())) as d \gset
select case when (:'d'::jsonb->>'inserted') = '1' and (:'d'::jsonb->'by_src') = '{"METAR": 1}'::jsonb then 'ok   by_src counts only rows that are really new, per source' else 'FAIL: by_src ' || :'d' end;
-- (ε) δεύτερο COR: αλυσίδα αρχικό → COR 1 → (ίδιο COR 1) → COR 2 → (κανονικό) → (COR παλαιότερο από το 2)
select :'r0'::timestamptz + interval '2 hours' as t2 \gset
select pg_temp.put(pg_temp.o('LCRA', :'t2', 'METAR', '', 30, 60, 'METAR LCRA 06003KT', false, :'t2'::timestamptz + interval '5 minutes', :'t2'::timestamptz + interval '2 minutes')) as c0 \gset
select pg_temp.put(pg_temp.o('LCRA', :'t2', 'METAR', '', 100, 60, 'METAR COR LCRA 06010KT', true, :'t2'::timestamptz + interval '15 minutes', :'t2'::timestamptz + interval '12 minutes')) as c1 \gset
select pg_temp.put(pg_temp.o('LCRA', :'t2', 'METAR', '', 100, 60, 'METAR COR LCRA 06010KT', true, :'t2'::timestamptz + interval '25 minutes', :'t2'::timestamptz + interval '12 minutes')) as c1b \gset
select pg_temp.put(pg_temp.o('LCRA', :'t2', 'METAR', '', 120, 70, 'METAR COR LCRA 07012KT', true, :'t2'::timestamptz + interval '35 minutes', :'t2'::timestamptz + interval '31 minutes')) as c2 \gset
select pg_temp.put(pg_temp.o('LCRA', :'t2', 'METAR', '', 30, 60, 'METAR LCRA 06003KT', false, :'t2'::timestamptz + interval '45 minutes', :'t2'::timestamptz + interval '2 minutes')) as c3 \gset
select pg_temp.put(pg_temp.o('LCRA', :'t2', 'METAR', '', 100, 60, 'METAR COR LCRA 06010KT', true, :'t2'::timestamptz + interval '55 minutes', :'t2'::timestamptz + interval '12 minutes')) as c4 \gset
select case when (:'c1'::jsonb->>'corrected') = '1' and (:'c1b'::jsonb->>'corrected') = '0' and (:'c2'::jsonb->>'corrected') = '1' and (:'c3'::jsonb->>'corrected') = '0' and (:'c4'::jsonb->>'corrected') = '0'
  then 'ok   a second correction replaces the first; the same correction again, a plain report, or an older correction never do' else 'FAIL: second COR ' || :'c1' || :'c1b' || :'c2' || :'c3' || :'c4' end;
select case when (select ws = 120 and wd = 70 and is_cor and cor_n = 2 and raw = 'METAR COR LCRA 07012KT' and receipt_utc = :'t2'::timestamptz + interval '31 minutes'
    and retrieved_utc = :'t2'::timestamptz + interval '5 minutes' and updated_utc = :'t2'::timestamptz + interval '35 minutes' from public.vf_obs where station = 'LCRA')
  then 'ok   the row holds the latest correction; first receipt by us is kept' else 'FAIL: COR row' end;
select case when (select jsonb_array_length(hist) = 2 and (hist->0->>'ws') = '30' and (hist->0->>'is_cor') = 'false' and (hist->0->>'raw') = 'METAR LCRA 06003KT'
    and (hist->1->>'ws') = '100' and (hist->1->>'is_cor') = 'true' and (hist->1->>'until')::timestamptz = :'t2'::timestamptz + interval '35 minutes' from public.vf_obs where station = 'LCRA')
  then 'ok   every replaced version (the original too) stays in hist, in order' else 'FAIL: hist ' || (select hist::text from public.vf_obs where station = 'LCRA') end;
-- χωρίς receipt_utc (π.χ. γραμμή του vf5 που διορθώνεται): κρίνει μόνο το κείμενο
select pg_temp.put(pg_temp.o('LCEN', :'t2', 'METAR', '', 30, 60, 'METAR LCEN A', false, now())) as n0 \gset
select pg_temp.put(pg_temp.o('LCEN', :'t2', 'METAR', '', 40, 60, 'METAR COR LCEN B', true, now())) as n1 \gset
select pg_temp.put(pg_temp.o('LCEN', :'t2', 'METAR', '', 50, 60, 'METAR COR LCEN C', true, now())) as n2 \gset
select pg_temp.put(pg_temp.o('LCEN', :'t2', 'METAR', '', 55, 60, null, true, now())) as n3 \gset
select case when (:'n2'::jsonb->>'corrected') = '1' and (:'n3'::jsonb->>'corrected') = '0' and (select ws = 50 and cor_n = 2 from public.vf_obs where station = 'LCEN')
  then 'ok   without receipt times a different correction text still replaces; a correction with no text does not' else 'FAIL: COR without receipt ' || :'n2' || :'n3' end;
-- όριο: έως 5 αντικαταστάσεις ανά μέτρηση
do $$ declare i int; t timestamptz := date_trunc('hour', now()) - interval '3 hours'; begin
  perform public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'CAP', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 10, 'raw', 'P', 'is_cor', false, 'retrieved_utc', now()))));
  for i in 1..8 loop perform public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'CAP', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 10 + i, 'raw', 'COR ' || i, 'is_cor', true, 'retrieved_utc', now())))); end loop;
  if (select cor_n = 5 and ws = 15 and jsonb_array_length(hist) = 5 from public.vf_obs where station = 'CAP') then raise notice 'ok   at most five replacements per observation';
  else raise notice 'FAIL: COR cap %', (select cor_n || '/' || ws from public.vf_obs where station = 'CAP'); end if; end $$;
do $$ begin begin insert into public.vf_obs (station, t, src, ws, rep) values ('X', now(), 'DoM', 10, -1); raise notice 'FAIL: negative rep accepted';
  exception when check_violation then raise notice 'ok   rep cannot be negative'; end; end $$;
select case when not has_function_privilege('anon', 'public.vf_store_obs(jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.vf_store_obs(jsonb)', 'execute')
  and has_function_privilege('service_role', 'public.vf_store_obs(jsonb)', 'execute') then 'ok   the new vf_store_obs is still server-only' else 'FAIL: p2 grants' end;
set role service_role;
select case when (public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'SR', 't', now() - interval '1 hour', 'src', 'DoM', 'sensor', '', 'ws', 5, 'retrieved_utc', now()))))->>'inserted') = '1'
  then 'ok   service_role can call the new vf_store_obs' else 'FAIL: service_role call' end;
reset role;
