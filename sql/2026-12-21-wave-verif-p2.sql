-- Alkyon · Κύμα · m-wave-p2 (21/12/2026, συλλέκτης vf6): η λίστα «μετά την έναρξη» του 5ου ελέγχου του ChatGPT, μέρος βάσης.
-- ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Θέλει χωριστό «ναι» του Dinos. Αναίρεση: sql/2026-12-21-wave-verif-p2-rollback.sql.
-- ΣΕΙΡΑ: τρέχει ΜΕΤΑ το sql/2026-12-20-wave-verif.sql και ΠΡΙΝ από το deploy του συλλέκτη vf6. Ο vf5 που τρέχει σήμερα δουλεύει κανονικά και με
-- αυτό (δεν στέλνει receipt_utc → NULL· αγνοεί το by_src). Τρέχει με ασφάλεια και δεύτερη φορά. Δεν σβήνει και δεν αλλάζει καμία γραμμή.
-- ΠΡΟΣΟΧΗ: αν ξανατρέξει το sql/2026-12-20-wave-verif.sql, η vf_store_obs γυρίζει στην παλιά της μορφή → ξανατρέξε αμέσως μετά αυτό το αρχείο.
--
-- Νέες στήλες στο vf_obs (μόνο προσθήκες· στην Postgres 11+ δεν ξαναγράφεται ο πίνακας):
--   receipt_utc  πότε παρέλαβε το δελτίο ο πάροχος (receiptTime του METAR) = πότε ήταν πραγματικά διαθέσιμο. NULL για το ΤΜ και για ό,τι γράφτηκε πριν.
--   rep          πόσες ΣΥΝΕΧΟΜΕΝΕΣ προηγούμενες μετρήσεις του ίδιου αισθητήρα είχαν ακριβώς τον ίδιο άνεμο (ταχύτητα, διεύθυνση, VRB). 0 = άλλαξε.
--                Δεν απορρίπτει τίποτα: στη Φάση 3 αποφασίζεται από ποιο rep και πάνω (και με ws > 0) ο αισθητήρας θεωρείται «κολλημένος».
--                Μετριέται από τη στιγμή του migration και μετά (οι παλιές γραμμές έχουν 0).
--   cor_n, hist  πόσες φορές αντικαταστάθηκε η μέτρηση από διορθωμένο δελτίο (COR), και οι τιμές που αντικαταστάθηκαν, με τη σειρά.
alter table public.vf_obs add column if not exists receipt_utc timestamptz;
alter table public.vf_obs add column if not exists rep smallint not null default 0 check (rep >= 0);
alter table public.vf_obs add column if not exists cor_n smallint not null default 0 check (cor_n >= 0);
alter table public.vf_obs add column if not exists hist jsonb;

-- Ίδια με του 2026-12-20, με τέσσερις αλλαγές:
--   (1) γράφει το receipt_utc· (2) γράφει το rep· (3) ΔΕΥΤΕΡΟ COR: διορθωμένο δελτίο αντικαθιστά και προηγούμενο διορθωμένο, όταν το κείμενό του
--   διαφέρει και δεν είναι παλαιότερο (κατά receipt_utc, όπου υπάρχει)· έως 5 αντικαταστάσεις ανά μέτρηση· κάθε τιμή που αντικαθίσταται μένει στο
--   hist (και η αρχική, που ως τώρα χανόταν)· το κανονικό δελτίο ΠΟΤΕ δεν αντικαθιστά διορθωμένο· (4) επιστρέφει και by_src = νέες γραμμές ανά πηγή.
create or replace function public.vf_store_obs(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_catalog as $$
declare ins int := 0; cor int := 0; bys jsonb := '{}'::jsonb; locs jsonb := '{}'::jsonb; moved jsonb := '[]'::jsonb; s record; l smallint;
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
      coalesce((r->>'is_cor')::boolean, false) as is_cor, (r->>'retrieved_utc')::timestamptz as retrieved_utc, (r->>'receipt_utc')::timestamptz as receipt_utc,
      (locs->>((r->>'station') || '|' || (r->>'src')))::smallint as loc
    from jsonb_array_elements(coalesce(p->'rows', '[]'::jsonb)) r),
  u as (update public.vf_obs o set rtype = x.rtype, ws = x.ws, wd = x.wd, wd_vrb = x.wd_vrb, wg = x.wg, pres = x.pres, pres_type = x.pres_type,
      report_utc = x.report_utc, receipt_utc = x.receipt_utc, raw = x.raw, is_cor = true, updated_utc = x.retrieved_utc, loc = coalesce(x.loc, o.loc),
      cor_n = o.cor_n + 1,
      hist = coalesce(o.hist, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('rtype', o.rtype, 'ws', o.ws, 'wd', o.wd, 'wd_vrb', o.wd_vrb, 'wg', o.wg,
        'pres', o.pres, 'pres_type', o.pres_type, 'report_utc', o.report_utc, 'receipt_utc', o.receipt_utc, 'raw', o.raw, 'is_cor', o.is_cor,
        'from', coalesce(o.updated_utc, o.retrieved_utc), 'until', x.retrieved_utc))
    from x where o.station = x.station and o.t = x.t and o.src = x.src and o.sensor = x.sensor and x.is_cor
      and (not o.is_cor
        or (o.cor_n < 5 and x.raw is not null and x.raw is distinct from o.raw
            and (o.receipt_utc is null or x.receipt_utc is null or x.receipt_utc >= o.receipt_utc)))
    returning 1),
  i as (insert into public.vf_obs (station, t, src, sensor, rtype, ws, wd, wd_vrb, wg, pres, pres_type, report_utc, receipt_utc, raw, is_cor, retrieved_utc, loc, rep)
    select y.station, y.t, y.src, y.sensor, y.rtype, y.ws, y.wd, y.wd_vrb, y.wg, y.pres, y.pres_type, y.report_utc, y.receipt_utc, y.raw, y.is_cor, y.retrieved_utc, y.loc,
      case when pv.ws is not distinct from y.ws and pv.wd is not distinct from y.wd and pv.wd_vrb is not distinct from y.wd_vrb and pv.t is not null
        then least(pv.rep + 1, 30000) else 0 end
    from (select distinct on (station, t, src, sensor) * from x order by station, t, src, sensor, is_cor desc) y
    left join lateral (select o.t, o.ws, o.wd, o.wd_vrb, o.rep from public.vf_obs o
      where o.station = y.station and o.src = y.src and o.sensor = y.sensor and o.t < y.t order by o.t desc limit 1) pv on true
    on conflict (station, t, src, sensor) do nothing returning src)
  select (select count(*) from i), (select count(*) from u), (select coalesce(jsonb_object_agg(z.src, z.n), '{}'::jsonb) from (select src, count(*) as n from i group by src) z) into ins, cor, bys;
  return jsonb_build_object('inserted', ins, 'corrected', cor, 'moved', moved, 'by_src', bys);
end $$;

revoke all on function public.vf_store_obs(jsonb) from public, anon, authenticated;
grant execute on function public.vf_store_obs(jsonb) to service_role;
