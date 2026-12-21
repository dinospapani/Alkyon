-- m-wave-p2 (vf6): νέες στήλες του vf_obs και η νέα vf_store_obs. Τυπώνει «ok …» ή «FAIL …». Όλες οι ώρες είναι σχετικές με το now().
-- Τρέχει πάνω σε καθαρούς πίνακες vf_* (αμέσως μετά το sql/2026-12-20-wave-verif.sql + sql/2026-12-21-wave-verif-p2.sql).
select date_trunc('hour', now()) - interval '6 hours' as r0 \gset
create or replace function pg_temp.o(st text, t timestamptz, src text, sensor text, ws int, wd int, raw text, cor boolean, at timestamptz, rc timestamptz default null) returns jsonb language sql as
$$ select jsonb_strip_nulls(jsonb_build_object('station', st, 't', t, 'src', src, 'sensor', sensor, 'rtype', src, 'ws', ws, 'wd', wd, 'pres', 10262, 'pres_type', 'qnh', 'raw', raw, 'is_cor', cor, 'retrieved_utc', at, 'receipt_utc', rc)) $$;
create or replace function pg_temp.put(variadic r jsonb[]) returns jsonb language sql as $$ select public.vf_store_obs(jsonb_build_object('rows', to_jsonb(r))) $$;
select case when (select count(*) = 4 from information_schema.columns where table_schema = 'public' and table_name = 'vf_obs' and column_name in ('receipt_utc', 'rep', 'cor_n', 'hist'))
  and exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'vf_obs' and column_name = 'receipt_seen_utc')
  then 'ok   p2 adds its columns to vf_obs' else 'FAIL: p2 columns' end;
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
-- ===== 2ος γύρος: τα σενάρια του ελέγχου του ChatGPT στο bf6657d =====
create or replace function pg_temp.act(st text) returns text language sql as $$ select raw || '/' || cor_n from public.vf_obs where station = st $$;
create or replace function pg_temp.hraws(st text, ap boolean) returns text language sql as
$$ select coalesce(string_agg(h->>'raw', ',' order by h->>'raw'), '') from public.vf_obs v, jsonb_array_elements(coalesce(v.hist, '[]'::jsonb)) h where v.station = st and (h->>'applied')::boolean = ap $$;
select :'r0'::timestamptz + interval '3 hours' as t3 \gset
-- [P0.1] Original 09:01 → B 09:02 → C 09:03 → B χωρίς ώρα → C 09:03 → B χωρίς ώρα → D 09:07: πρέπει να καταλήγει στο D
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 10, 60, 'ORIG', false, now(), :'t3'::timestamptz + interval '1 minute')) as p0 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 20, 60, 'COR B', true, now(), :'t3'::timestamptz + interval '2 minutes')) as p1 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 30, 60, 'COR C', true, now(), :'t3'::timestamptz + interval '3 minutes')) as p2 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 20, 60, 'COR B', true, now())) as p3 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 30, 60, 'COR C', true, now(), :'t3'::timestamptz + interval '3 minutes')) as p4 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 20, 60, 'COR B', true, now())) as p5 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 40, 60, 'COR D', true, now(), :'t3'::timestamptz + interval '7 minutes')) as p6 \gset
select case when pg_temp.act('S1') = 'COR D/3' and (:'p3'::jsonb->>'corrected') = '0' and (:'p4'::jsonb->>'corrected') = '0' and (:'p5'::jsonb->>'corrected') = '0' and (:'p6'::jsonb->>'corrected') = '1'
  and pg_temp.hraws('S1', true) = 'COR B,COR C,ORIG' and pg_temp.hraws('S1', false) = '' and (select ws = 40 from public.vf_obs where station = 'S1')
  then 'ok   [P0.1] a correction seen before never comes back and never uses up the limit; the truly newest one wins' else 'FAIL: [P0.1] ' || pg_temp.act('S1') || ' ' || pg_temp.hraws('S1', true) end;
-- αχρονολόγητη διόρθωση με ΝΕΟ κείμενο δεν εκτοπίζει χρονολογημένη· μένει στο ιστορικό ως «δεν εφαρμόστηκε»
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 50, 60, 'COR E', true, now())) as p7 \gset
select pg_temp.put(pg_temp.o('S1', :'t3', 'METAR', '', 60, 60, 'COR F', true, now(), :'t3'::timestamptz + interval '7 minutes')) as p8 \gset
select case when pg_temp.act('S1') = 'COR D/3' and (:'p7'::jsonb->>'held') = '1' and (:'p8'::jsonb->>'held') = '1' and pg_temp.hraws('S1', false) = 'COR E,COR F'
  then 'ok   an undated correction never displaces a dated one; same receipt time with other text is ambiguous; both are kept as not applied' else 'FAIL: undated / ambiguous ' || pg_temp.act('S1') || ' ' || pg_temp.hraws('S1', false) end;
-- [P0.2] δύο διορθώσεις στην ΙΔΙΑ παρτίδα: ίδιο αποτέλεσμα και με τις δύο σειρές εισόδου, και η άλλη έκδοση δεν χάνεται
select pg_temp.put(pg_temp.o('S2', :'t3', 'METAR', '', 20, 60, 'COR B', true, now(), :'t3'::timestamptz + interval '2 minutes'), pg_temp.o('S2', :'t3', 'METAR', '', 30, 60, 'COR C', true, now(), :'t3'::timestamptz + interval '3 minutes')) as q1 \gset
select pg_temp.put(pg_temp.o('S3', :'t3', 'METAR', '', 30, 60, 'COR C', true, now(), :'t3'::timestamptz + interval '3 minutes'), pg_temp.o('S3', :'t3', 'METAR', '', 20, 60, 'COR B', true, now(), :'t3'::timestamptz + interval '2 minutes')) as q2 \gset
select case when pg_temp.act('S2') = 'COR C/1' and pg_temp.act('S3') = 'COR C/1' and pg_temp.hraws('S2', true) = 'COR B' and pg_temp.hraws('S3', true) = 'COR B'
  and (select count(*) = 2 and min(ws) = 30 and max(ws) = 30 from public.vf_obs where station in ('S2', 'S3'))
  then 'ok   [P0.2] two corrections in one batch give the same active report and history in either input order' else 'FAIL: [P0.2] ' || pg_temp.act('S2') || ' ' || pg_temp.act('S3') end;
-- το ίδιο με κανονικό + διόρθωση + κανονικό στην ίδια παρτίδα, και με παρτίδα πάνω σε αποθηκευμένη μέτρηση
select pg_temp.put(pg_temp.o('S4', :'t3', 'METAR', '', 20, 60, 'COR B', true, now(), :'t3'::timestamptz + interval '2 minutes'), pg_temp.o('S4', :'t3', 'METAR', '', 10, 60, 'ORIG', false, now(), :'t3'::timestamptz + interval '1 minute')) as q3 \gset
select pg_temp.put(pg_temp.o('S4', :'t3', 'METAR', '', 40, 60, 'COR D', true, now(), :'t3'::timestamptz + interval '7 minutes'), pg_temp.o('S4', :'t3', 'METAR', '', 30, 60, 'COR C', true, now(), :'t3'::timestamptz + interval '3 minutes')) as q4 \gset
select case when pg_temp.act('S4') = 'COR D/3' and (:'q3'::jsonb->>'inserted') = '1' and (:'q3'::jsonb->>'corrected') = '1' and (:'q4'::jsonb->>'corrected') = '2' and pg_temp.hraws('S4', true) = 'COR B,COR C,ORIG'
  then 'ok   a plain report and its corrections in one batch are applied in order of receipt' else 'FAIL: mixed batch ' || pg_temp.act('S4') || :'q3' || :'q4' end;
-- [P1.1] διόρθωση που αλλάζει τη θέση του σταθμού: το ιστορικό κρατά την προηγούμενη θέση
create or replace function pg_temp.st5(lat numeric) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('code', 'S5', 'src', 'METAR', 'name', 'S5', 'lat', lat, 'lon', 33.0)) $$;
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st5(34.50), 'rows', jsonb_build_array(pg_temp.o('S5', :'t3', 'METAR', '', 10, 60, 'ORIG', false, now(), :'t3'::timestamptz + interval '1 minute')))) as l1 \gset
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st5(34.60), 'rows', jsonb_build_array(pg_temp.o('S5', :'t3', 'METAR', '', 20, 60, 'COR B', true, now(), :'t3'::timestamptz + interval '2 minutes')))) as l2 \gset
select case when (select loc = 2 and (hist->0->>'loc') = '1' and (hist->0->>'raw') = 'ORIG' and (hist->0->>'applied') = 'true' and (hist->0 ? 'from') and (hist->0 ? 'until') from public.vf_obs where station = 'S5')
  then 'ok   [P1.1] when a correction changes the station position, history keeps the previous position' else 'FAIL: [P1.1] ' || (select hist::text from public.vf_obs where station = 'S5') end;
-- [P1.2] rep μέσα στην ίδια παρτίδα· μηδενίζει σε αλλαγή θέσης και σε κενό πάνω από 3 ώρες
select pg_temp.put(pg_temp.o('S6', :'t3', 'DoM', '', 70, 200, null, false, now()), pg_temp.o('S6', :'t3'::timestamptz + interval '20 minutes', 'DoM', '', 70, 200, null, false, now()),
  pg_temp.o('S6', :'t3'::timestamptz + interval '10 minutes', 'DoM', '', 70, 200, null, false, now())) as b1 \gset
select pg_temp.put(pg_temp.o('S6', :'t3'::timestamptz + interval '3 hours 30 minutes', 'DoM', '', 70, 200, null, false, now())) as b2 \gset
select case when (select array_agg(rep order by t) = array[0, 1, 2, 0]::smallint[] from public.vf_obs where station = 'S6')
  then 'ok   [P1.2] rep counts identical readings inside one batch too, and restarts after a gap of more than three hours' else 'FAIL: [P1.2] ' || (select array_agg(rep order by t)::text from public.vf_obs where station = 'S6') end;
create or replace function pg_temp.st7(lat numeric) returns jsonb language sql as $$ select jsonb_build_array(jsonb_build_object('code', 'S7', 'src', 'DoM', 'name', 'S7', 'lat', lat, 'lon', 33.0)) $$;
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st7(34.50), 'rows', jsonb_build_array(pg_temp.o('S7', :'t3', 'DoM', '', 70, 200, null, false, now())))) as v1 \gset
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st7(34.50), 'rows', jsonb_build_array(pg_temp.o('S7', :'t3'::timestamptz + interval '10 minutes', 'DoM', '', 70, 200, null, false, now())))) as v2 \gset
select public.vf_store_obs(jsonb_build_object('stations', pg_temp.st7(34.60), 'rows', jsonb_build_array(pg_temp.o('S7', :'t3'::timestamptz + interval '20 minutes', 'DoM', '', 70, 200, null, false, now())))) as v3 \gset
select case when (select array_agg(rep order by t) = array[0, 1, 0]::smallint[] and array_agg(loc order by t) = array[1, 1, 2]::smallint[] from public.vf_obs where station = 'S7')
  then 'ok   rep restarts when the station reports another position' else 'FAIL: rep and loc' end;
-- ===== 3ος γύρος: τα σενάρια του 2ου ελέγχου του ChatGPT στο 48e3a54 =====
select :'r0'::timestamptz + interval '4 hours' as t4 \gset
-- [P0.2 Α] C χωρίς ώρα → το ίδιο C με ώρα 09:03 (συμπληρώνεται, δεν μετρά) → B 09:02 (παλαιότερο): ενεργό μένει το C
select pg_temp.put(pg_temp.o('U1', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '10 minutes')) as a1 \gset
select pg_temp.put(pg_temp.o('U1', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '20 minutes', :'t4'::timestamptz + interval '3 minutes')) as a2 \gset
select pg_temp.put(pg_temp.o('U1', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '30 minutes', :'t4'::timestamptz + interval '2 minutes')) as a3 \gset
select case when pg_temp.act('U1') = 'COR C/0' and (:'a2'::jsonb->>'corrected') = '0' and (:'a3'::jsonb->>'corrected') = '0' and (:'a3'::jsonb->>'held') = '1'
  and (select receipt_utc = :'t4'::timestamptz + interval '3 minutes' and receipt_seen_utc = :'t4'::timestamptz + interval '20 minutes' and retrieved_utc = :'t4'::timestamptz + interval '10 minutes' and ws = 30 from public.vf_obs where station = 'U1')
  then 'ok   [r3:P0.2] the same report arriving later with a receipt time completes it (not counted); an older dated correction then cannot displace it' else 'FAIL: [r3:P0.2 A] ' || pg_temp.act('U1') || :'a2' || :'a3' end;
-- [P0.2 Β] C 09:03 → B χωρίς ώρα (δεν εφαρμόζεται) → το ίδιο B με ώρα 09:05 (νέο τεκμήριο: ξανακρίνεται και γίνεται ενεργό) → B ξανά (αγνοείται)
select pg_temp.put(pg_temp.o('U2', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '10 minutes', :'t4'::timestamptz + interval '3 minutes')) as b1 \gset
select pg_temp.put(pg_temp.o('U2', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '20 minutes')) as b2 \gset
select pg_temp.put(pg_temp.o('U2', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '30 minutes', :'t4'::timestamptz + interval '5 minutes')) as b3 \gset
select pg_temp.put(pg_temp.o('U2', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '40 minutes', :'t4'::timestamptz + interval '5 minutes')) as b4 \gset
select case when (:'b2'::jsonb->>'held') = '1' and (:'b3'::jsonb->>'corrected') = '1' and (:'b4'::jsonb->>'corrected') = '0' and (:'b4'::jsonb->>'held') = '0' and pg_temp.act('U2') = 'COR B/1'
  and pg_temp.hraws('U2', true) = 'COR C' and pg_temp.hraws('U2', false) = 'COR B' and (select receipt_utc = :'t4'::timestamptz + interval '5 minutes' from public.vf_obs where station = 'U2')
  and (select (hist->0->>'seen')::timestamptz = :'t4'::timestamptz + interval '20 minutes' and (hist->0->>'rejudged')::timestamptz = :'t4'::timestamptz + interval '30 minutes' and (hist->0->>'receipt_utc') is null from public.vf_obs where station = 'U2')
  then 'ok   [r3:P0.2] a correction first seen without a receipt time is judged again when the time arrives' else 'FAIL: [r3:P0.2 B] ' || pg_temp.act('U2') || :'b2' || :'b3' || :'b4' end;
-- ήδη εφαρμοσμένη και αντικατεστημένη διόρθωση που ξανάρχεται ΧΩΡΙΣ νέο τεκμήριο αγνοείται (όπως πριν)
select pg_temp.put(pg_temp.o('U2', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '50 minutes', :'t4'::timestamptz + interval '3 minutes')) as b5 \gset
select case when pg_temp.act('U2') = 'COR B/1' and (:'b5'::jsonb->>'corrected') = '0' and (:'b5'::jsonb->>'held') = '0' then 'ok   a replaced correction coming back with nothing new is ignored' else 'FAIL: replaced correction back ' || :'b5' end;
-- [3ος έλεγχος, τελευταίο εύρημα] B χωρίς ώρα → B με ώρα (συμπληρώνεται) → C νεότερο: το ιστορικό του B κρατά ΚΑΙ το πότε μάθαμε την ώρα του
select pg_temp.put(pg_temp.o('U5', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '1 minute')) as e1 \gset
select pg_temp.put(pg_temp.o('U5', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '5 minutes', :'t4'::timestamptz + interval '1 minute')) as e2 \gset
select pg_temp.put(pg_temp.o('U5', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '7 minutes', :'t4'::timestamptz + interval '6 minutes')) as e3 \gset
select case when pg_temp.act('U5') = 'COR C/1' and (select (hist->0->>'receipt_seen_utc')::timestamptz = :'t4'::timestamptz + interval '5 minutes' and (hist->0->>'receipt_utc')::timestamptz = :'t4'::timestamptz + interval '1 minute'
    and (hist->0->>'from')::timestamptz = :'t4'::timestamptz + interval '1 minute' and receipt_seen_utc is null from public.vf_obs where station = 'U5')
  then 'ok   [r3+] history keeps when we learned the receipt time of a replaced version' else 'FAIL: [r3+] receipt_seen in hist ' || (select hist::text from public.vf_obs where station = 'U5') end;
-- [P1.1] δύο διορθώσεις ΧΩΡΙΣ ώρα παρόχου: κρίνει πότε τις παραλάβαμε εμείς· η παλαιότερη δεν εκτοπίζει τη νεότερη· ίδια στιγμή = αμφίβολη
select pg_temp.put(pg_temp.o('U3', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '5 minutes')) as c1 \gset
select pg_temp.put(pg_temp.o('U3', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '2 minutes')) as c2 \gset
select pg_temp.put(pg_temp.o('U3', :'t4', 'METAR', '', 40, 60, 'COR D', true, :'t4'::timestamptz + interval '5 minutes')) as c3 \gset
select pg_temp.put(pg_temp.o('U3', :'t4', 'METAR', '', 50, 60, 'COR E', true, :'t4'::timestamptz + interval '9 minutes')) as c4 \gset
select case when (:'c2'::jsonb->>'corrected') = '0' and (:'c3'::jsonb->>'corrected') = '0' and (:'c4'::jsonb->>'corrected') = '1' and pg_temp.act('U3') = 'COR E/1' and pg_temp.hraws('U3', false) = 'COR B,COR D'
  and (select (h->>'amb')::boolean from public.vf_obs v, jsonb_array_elements(v.hist) h where v.station = 'U3' and h->>'raw' = 'COR D')
  and not (select (h->>'amb')::boolean from public.vf_obs v, jsonb_array_elements(v.hist) h where v.station = 'U3' and h->>'raw' = 'COR B')
  then 'ok   [r3:P1.1] undated corrections are ordered by when we received them; an earlier one never replaces a later one; a tie is ambiguous' else 'FAIL: [r3:P1.1] ' || pg_temp.act('U3') || ' ' || pg_temp.hraws('U3', false) end;
-- κανένα διάστημα ιστορικού με until < from, ούτε όταν η διόρθωση έχει νεότερη ώρα παρόχου αλλά τη λάβαμε «νωρίτερα»
select pg_temp.put(pg_temp.o('U4', :'t4', 'METAR', '', 10, 60, 'ORIG', false, :'t4'::timestamptz + interval '10 minutes', :'t4'::timestamptz + interval '1 minute')) as d1 \gset
select pg_temp.put(pg_temp.o('U4', :'t4', 'METAR', '', 20, 60, 'COR B', true, :'t4'::timestamptz + interval '5 minutes', :'t4'::timestamptz + interval '2 minutes')) as d2 \gset
select pg_temp.put(pg_temp.o('U4', :'t4', 'METAR', '', 30, 60, 'COR C', true, :'t4'::timestamptz + interval '4 minutes', :'t4'::timestamptz + interval '3 minutes')) as d3 \gset
select case when pg_temp.act('U4') = 'COR C/2' and (select bool_and((h->>'until')::timestamptz >= (h->>'from')::timestamptz) and count(*) = 2 from public.vf_obs v, jsonb_array_elements(v.hist) h where v.station = 'U4' and (h->>'applied')::boolean)
  and (select updated_utc >= retrieved_utc from public.vf_obs where station = 'U4')
  then 'ok   [r3:P1.1] no history interval ever ends before it starts' else 'FAIL: [r3:P1.1] interval ' || (select hist::text from public.vf_obs where station = 'U4') end;
-- [P1.2] χωριστά όρια: έως 12 μη ενεργές εκδόσεις (η 13η μετριέται, δεν κρατιέται)· οι τιμές που υπήρξαν ενεργές κρατιούνται πάντα
do $$ declare i int; t timestamptz := date_trunc('hour', now()) - interval '2 hours'; j jsonb; begin
  perform public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'OV', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 10, 'raw', 'COR A', 'is_cor', true, 'retrieved_utc', t, 'receipt_utc', t + interval '1 minute'))));
  for i in 1..12 loop perform public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'OV', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 20 + i, 'raw', 'UND ' || i, 'is_cor', true, 'retrieved_utc', t + i * interval '1 minute')))); end loop;
  j := public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'OV', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 33, 'raw', 'UND 13', 'is_cor', true, 'retrieved_utc', t + interval '13 minutes'))));
  if (j->>'hist_overflow') = '1' and (j->>'held') = '0' and (select jsonb_array_length(hist) = 12 from public.vf_obs where station = 'OV') then raise notice 'ok   [r3:P1.2] the thirteenth unapplied correction is reported as hist_overflow, not dropped silently';
  else raise notice 'FAIL: [r3:P1.2] overflow %', j; end if;
  j := public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'OV', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 50, 'raw', 'COR Z', 'is_cor', true, 'retrieved_utc', t + interval '20 minutes', 'receipt_utc', t + interval '19 minutes'))));
  if (j->>'corrected') = '1' and (select ws = 50 and cor_n = 1 and jsonb_array_length(hist) = 13 and (hist->12->>'raw') = 'COR A' and (hist->12->>'applied') = 'true' from public.vf_obs where station = 'OV')
    then raise notice 'ok   [r3:P1.2] a version that was active is always kept, even when the unapplied ones are full';
  else raise notice 'FAIL: [r3:P1.2] applied after full %', j; end if; end $$;
select case when pg_get_functiondef('public.vf_store_obs(jsonb)'::regprocedure) ~ 'pg_advisory_xact_lock\(741100, 2\)' then 'ok   [r3:P0.1] vf_store_obs takes a transaction lock before anything else' else 'FAIL: [r3:P0.1] no lock' end;
-- όριο: έως 5 αντικαταστάσεις ανά μέτρηση
do $$ declare i int; t timestamptz := date_trunc('hour', now()) - interval '3 hours'; a0 timestamptz := now(); begin
  perform public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'CAP', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 10, 'raw', 'P', 'is_cor', false, 'retrieved_utc', a0))));
  for i in 1..8 loop perform public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'CAP', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 10 + i, 'raw', 'COR ' || i, 'is_cor', true, 'retrieved_utc', a0 + i * interval '10 minutes')))); end loop;
  if (select cor_n = 5 and ws = 15 and jsonb_array_length(hist) = 8 and (select count(*) from jsonb_array_elements(hist) h where (h->>'applied')::boolean) = 5
      and (hist->7->>'raw') = 'COR 8' and (hist->7->>'applied') = 'false' from public.vf_obs where station = 'CAP')
    and (public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'CAP', 't', t, 'src', 'METAR', 'sensor', '', 'ws', 99, 'raw', 'COR 9', 'is_cor', true, 'retrieved_utc', a0 + interval '2 hours'))))->>'capped') = '1'
    then raise notice 'ok   at most five replacements per observation; later corrections are kept in hist and reported as capped';
  else raise notice 'FAIL: COR cap %', (select cor_n || '/' || ws || '/' || jsonb_array_length(hist) from public.vf_obs where station = 'CAP'); end if; end $$;
do $$ begin begin insert into public.vf_obs (station, t, src, ws, rep) values ('X', now(), 'DoM', 10, -1); raise notice 'FAIL: negative rep accepted';
  exception when check_violation then raise notice 'ok   rep cannot be negative'; end; end $$;
select case when not has_function_privilege('anon', 'public.vf_store_obs(jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.vf_store_obs(jsonb)', 'execute')
  and has_function_privilege('service_role', 'public.vf_store_obs(jsonb)', 'execute') then 'ok   the new vf_store_obs is still server-only' else 'FAIL: p2 grants' end;
set role service_role;
select case when (public.vf_store_obs(jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('station', 'SR', 't', now() - interval '1 hour', 'src', 'DoM', 'sensor', '', 'ws', 5, 'retrieved_utc', now()))))->>'inserted') = '1'
  then 'ok   service_role can call the new vf_store_obs' else 'FAIL: service_role call' end;
reset role;
