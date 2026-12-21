-- Alkyon · Κύμα · m-wave-p2 (21/12/2026, συλλέκτης vf6): η λίστα «μετά την έναρξη» του 5ου ελέγχου του ChatGPT, μέρος βάσης.
-- 2ος και 3ος γύρος (Dinos 21/12 14:57 «Ναι προχώρα»): διορθώσεις από τους ελέγχους του ChatGPT στο bf6657d και στο 48e3a54 (claude/alkyon-m-wave-p2-branch-report-2026-12-21.md).
-- ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Θέλει χωριστό «ναι» του Dinos. Αναίρεση: sql/2026-12-21-wave-verif-p2-rollback.sql.
-- ΣΕΙΡΑ: τρέχει ΜΕΤΑ το sql/2026-12-20-wave-verif.sql και ΠΡΙΝ από το deploy του συλλέκτη vf6. Ο vf5 που τρέχει σήμερα δουλεύει κανονικά και με
-- αυτό (δεν στέλνει receipt_utc → NULL· αγνοεί τα νέα πεδία της απάντησης). Τρέχει με ασφάλεια και δεύτερη φορά. Δεν σβήνει καμία γραμμή.
-- ΠΡΟΣΟΧΗ: αν ξανατρέξει το sql/2026-12-20-wave-verif.sql, η vf_store_obs γυρίζει στην παλιά της μορφή → ξανατρέξε αμέσως μετά αυτό το αρχείο.
--
-- Νέες στήλες στο vf_obs (μόνο προσθήκες· στην Postgres 11+ δεν ξαναγράφεται ο πίνακας):
--   receipt_utc  πότε παρέλαβε το δελτίο ο πάροχος (receiptTime του METAR) = πότε ήταν πραγματικά διαθέσιμο. NULL για το ΤΜ και για ό,τι γράφτηκε πριν.
--   rep          πόσες ΣΥΝΕΧΟΜΕΝΕΣ προηγούμενες μετρήσεις του ίδιου αισθητήρα είχαν ακριβώς τον ίδιο άνεμο (ταχύτητα, διεύθυνση, VRB), στην ίδια θέση
--                (loc) και χωρίς κενό πάνω από 3 ώρες. 0 = άλλαξε. Δεν απορρίπτει τίποτα: στη Φάση 3 αποφασίζεται από ποιο rep και πάνω (με ws > 0)
--                ο αισθητήρας θεωρείται «κολλημένος». Υπολογίζεται ΜΙΑ φορά, στην εισαγωγή, από την αμέσως προηγούμενη αποθηκευμένη μέτρηση: μέτρηση
--                που έρχεται εκπρόθεσμα (παλαιότερη ώρα) ή διόρθωση ΔΕΝ ξαναϋπολογίζει τις επόμενες. Είναι βοήθημα· η Φάση 3 μπορεί πάντα να το
--                ξαναβγάλει από τις ίδιες τις μετρήσεις, που μένουν όλες. Μετριέται από το migration και μετά (οι παλιές γραμμές έχουν 0).
--   cor_n        πόσες φορές αντικαταστάθηκε η ενεργή τιμή από διορθωμένο δελτίο (COR). Έως 5.
--   receipt_seen_utc  NULL = η ώρα παραλαβής ήρθε μαζί με το δελτίο. Αλλιώς: πότε τη μάθαμε εκ των υστέρων (το ίδιο δελτίο ξαναήρθε με ώρα).
--   hist         ιστορικό εκδόσεων της μέτρησης (κάθε εγγραφή κρατά και το receipt_seen_utc / rejudged της, ώστε να ξέρουμε τι ξέραμε πότε), με τη σειρά: applied = true → τιμή που ήταν ενεργή και αντικαταστάθηκε (και η αρχική, που ως τώρα
--                χανόταν), με τη θέση της (loc) και από πότε / ως πότε ίσχυε· applied = false → διόρθωση που είδαμε αλλά ΔΕΝ έγινε ενεργή.
alter table public.vf_obs add column if not exists receipt_utc timestamptz;
alter table public.vf_obs add column if not exists rep smallint not null default 0 check (rep >= 0);
alter table public.vf_obs add column if not exists cor_n smallint not null default 0 check (cor_n >= 0);
alter table public.vf_obs add column if not exists hist jsonb;
alter table public.vf_obs add column if not exists receipt_seen_utc timestamptz;

-- Εγγραφή μετρήσεων σε ΜΙΑ συναλλαγή. ΠΡΩΤΑ η θέση κάθε σταθμού (όπως στο 2026-12-20, αμετάβλητο), ΜΕΤΑ οι μετρήσεις, καθεμία με το loc της.
-- Κανόνες διορθωμένου δελτίου (COR):
--   · κανονικό δελτίο ποτέ δεν αντικαθιστά τίποτα· η ώρα της πρώτης παραλαβής (retrieved_utc) δεν αλλάζει ποτέ·
--   · η πρώτη διόρθωση αντικαθιστά το κανονικό δελτίο·
--   · επόμενη διόρθωση αντικαθιστά την ενεργή ΜΟΝΟ αν είναι νεότερη: και οι δύο με ώρα παραλαβής παρόχου → αυστηρά μεγαλύτερη ώρα· μόνο η νέα έχει
--     ώρα → ναι· μόνο η ενεργή έχει ώρα → ΟΧΙ· καμία δεν έχει → μόνο αν την παραλάβαμε ΕΜΕΙΣ αυστηρά αργότερα· ίδια στιγμή = αμφίβολη (amb)·
--   · κείμενο που έχουμε ήδη δει για την ίδια μέτρηση (ενεργό ή στο ιστορικό) δεν αντικαθιστά και δεν μετρά (όχι εναλλαγές B/C/B/C)· αν όμως ως
--     τώρα το ξέραμε χωρίς ώρα παραλαβής και ήρθε με ώρα: στο ενεργό συμπληρώνεται η ώρα, στο ιστορικό ξανακρίνεται με το νέο τεκμήριο·
--   · έως 5 αντικαταστάσεις· ό,τι περισσεύει μετριέται στο capped·
--   · ό,τι αντικαθίσταται μένει ΠΑΝΤΑ στο hist, με διάστημα from ≤ until· ό,τι δεν έγινε ενεργό μένει επίσης (έως 12 τέτοιες εγγραφές· η 13η
--     μετριέται στο hist_overflow)· COR χωρίς θέση κρατά το loc της μέτρησης.
-- Μία εκτέλεση τη φορά (pg_advisory_xact_lock): οι ταυτόχρονες κλήσεις περιμένουν η μία την άλλη.
-- Επιστρέφει: inserted, corrected, moved (όπως πριν) + by_src (νέες γραμμές ανά πηγή), held (διορθώσεις που δεν έγιναν ενεργές), capped, hist_overflow.
create or replace function public.vf_store_obs(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_catalog as $$
declare ins int := 0; cor int := 0; held int := 0; capped int := 0; bys jsonb := '{}'::jsonb; locs jsonb := '{}'::jsonb; moved jsonb := '[]'::jsonb;
  s record; l smallint; x record; o public.vf_obs%rowtype; pv record; newer boolean; amb boolean; nrep smallint; nrow int; h jsonb; ofrom timestamptz; over int := 0;
begin
  -- Μία εκτέλεση τη φορά (κλείδωμα ως το τέλος της συναλλαγής): δύο ταυτόχρονες κλήσεις δεν βλέπουν η μία τις γραμμές της άλλης πριν από το commit,
  -- και χωρίς αυτό η δεύτερη θα έπεφτε σε unique violation (χάνοντας ΟΛΗ την παρτίδα της) ή θα έδινε την ίδια νέα έκδοση θέσης (loc) δύο φορές.
  perform pg_advisory_xact_lock(741100, 2);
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
  -- Οι μετρήσεις ΜΙΑ-ΜΙΑ, σε ΣΤΑΘΕΡΗ σειρά (ίδιο αποτέλεσμα όποια κι αν είναι η σειρά μέσα στην παρτίδα): ανά μέτρηση πρώτα το κανονικό δελτίο,
  -- μετά οι διορθώσεις κατά ώρα παραλαβής (όσες δεν έχουν ώρα, πρώτες). Κάθε γραμμή βλέπει ό,τι έγραψαν οι προηγούμενες της ίδιας παρτίδας.
  for x in select r->>'station' as station, (r->>'t')::timestamptz as t, r->>'src' as src, coalesce(r->>'sensor', '') as sensor, r->>'rtype' as rtype,
      (r->>'ws')::smallint as ws, (r->>'wd')::smallint as wd, coalesce((r->>'wd_vrb')::boolean, false) as wd_vrb, (r->>'wg')::smallint as wg,
      (r->>'pres')::smallint as pres, r->>'pres_type' as pres_type, (r->>'report_utc')::timestamptz as report_utc, r->>'raw' as raw,
      coalesce((r->>'is_cor')::boolean, false) as is_cor, (r->>'retrieved_utc')::timestamptz as retrieved_utc, (r->>'receipt_utc')::timestamptz as receipt_utc,
      (locs->>((r->>'station') || '|' || (r->>'src')))::smallint as loc
    from jsonb_array_elements(coalesce(p->'rows', '[]'::jsonb)) r
    order by 1, 2, 3, 4, coalesce((r->>'is_cor')::boolean, false), (r->>'receipt_utc')::timestamptz nulls first, r->>'raw' nulls first, (r->>'retrieved_utc')::timestamptz loop
    select * into o from public.vf_obs v where v.station = x.station and v.t = x.t and v.src = x.src and v.sensor = x.sensor for update;
    if not found then
      -- rep: ίδιος άνεμος με την αμέσως προηγούμενη αποθηκευμένη μέτρηση του ίδιου αισθητήρα, στην ίδια θέση (loc) και όχι πάνω από 3 ώρες πριν
      select v.t, v.ws, v.wd, v.wd_vrb, v.rep, v.loc into pv from public.vf_obs v
        where v.station = x.station and v.src = x.src and v.sensor = x.sensor and v.t < x.t order by v.t desc limit 1;
      nrep := case when pv.t is not null and x.t - pv.t <= interval '3 hours' and pv.loc is not distinct from x.loc
        and pv.ws is not distinct from x.ws and pv.wd is not distinct from x.wd and pv.wd_vrb is not distinct from x.wd_vrb then least(pv.rep + 1, 30000) else 0 end;
      insert into public.vf_obs (station, t, src, sensor, rtype, ws, wd, wd_vrb, wg, pres, pres_type, report_utc, receipt_utc, raw, is_cor, retrieved_utc, loc, rep)
      values (x.station, x.t, x.src, x.sensor, x.rtype, x.ws, x.wd, x.wd_vrb, x.wg, x.pres, x.pres_type, x.report_utc, x.receipt_utc, x.raw, x.is_cor, x.retrieved_utc, x.loc, nrep)
      on conflict (station, t, src, sensor) do nothing;
      get diagnostics nrow = row_count;
      if nrow > 0 then ins := ins + 1; bys := jsonb_set(bys, array[x.src], to_jsonb(coalesce((bys->>x.src)::int, 0) + 1)); end if;
      continue;
    end if;
    if not x.is_cor then continue; end if;   -- η πρώτη παραλαβή μένει· κανονικό δελτίο ΠΟΤΕ δεν αντικαθιστά τίποτα
    ofrom := coalesce(o.updated_utc, o.retrieved_utc);   -- από πότε έχουμε την ενεργή τιμή
    -- (α) Το ίδιο κείμενο με την ΕΝΕΡΓΗ τιμή: δεν αντικαθιστά και δεν μετρά. Αν όμως η ενεργή δεν είχε ώρα παραλαβής και τώρα ήρθε, συμπληρώνεται
    --     (και γράφεται πότε τη μάθαμε), ώστε παλαιότερη χρονολογημένη διόρθωση να μην μπορεί αργότερα να την εκτοπίσει.
    if x.raw is not null and x.raw is not distinct from o.raw then
      if o.receipt_utc is null and x.receipt_utc is not null then
        update public.vf_obs v set receipt_utc = x.receipt_utc, receipt_seen_utc = x.retrieved_utc
        where v.station = x.station and v.t = x.t and v.src = x.src and v.sensor = x.sensor;
      end if;
      continue;
    end if;
    -- (β) Κείμενο που υπάρχει στο ιστορικό: αγνοείται, ΕΚΤΟΣ αν ως τώρα το ξέραμε μόνο χωρίς ώρα παραλαβής και τώρα ήρθε με ώρα (νέο τεκμήριο):
    --     τότε ξανακρίνεται από την αρχή. Η παλιά εγγραφή «δεν εφαρμόστηκε» ΜΕΝΕΙ (με το πότε την πρωτοείδαμε) και σημειώνεται rejudged = πότε
    --     ήρθε η ώρα· αν και πάλι δεν εφαρμοστεί, γράφεται δίπλα της νέα εγγραφή με την ώρα. Τίποτα δεν βγαίνει από το ιστορικό.
    if x.raw is not null and exists (select 1 from jsonb_array_elements(coalesce(o.hist, '[]'::jsonb)) e where e->>'raw' = x.raw) then
      if x.receipt_utc is null or exists (select 1 from jsonb_array_elements(o.hist) e where e->>'raw' = x.raw and (e->>'receipt_utc') is not null) then continue; end if;
      select coalesce(jsonb_agg(case when e->>'raw' = x.raw and not coalesce((e->>'applied')::boolean, false) and not (e ? 'rejudged')
          then e || jsonb_build_object('rejudged', x.retrieved_utc) else e end order by k), '[]'::jsonb) into h
        from jsonb_array_elements(o.hist) with ordinality as z(e, k);
      o.hist := h;
      update public.vf_obs v set hist = h where v.station = x.station and v.t = x.t and v.src = x.src and v.sensor = x.sensor;
    end if;
    amb := false;
    if not o.is_cor then newer := true;                                   -- πρώτη διόρθωση κανονικού δελτίου
    elsif x.raw is null then continue;                                    -- διόρθωση χωρίς κείμενο δεν συγκρίνεται με άλλη διόρθωση
    elsif x.receipt_utc is not null and o.receipt_utc is not null then    -- και οι δύο με ώρα παρόχου: αυστηρά νεότερη· ίδια ώρα, άλλο κείμενο = αμφίβολο
      newer := x.receipt_utc > o.receipt_utc; amb := x.receipt_utc = o.receipt_utc;
    elsif x.receipt_utc is not null then newer := true;                   -- χρονολογημένη διόρθωση υπερισχύει αχρονολόγητης
    elsif o.receipt_utc is not null then newer := false;                  -- αχρονολόγητη ΔΕΝ εκτοπίζει χρονολογημένη
    else                                                                  -- καμία ώρα παρόχου: κρίνει πότε τις παραλάβαμε ΕΜΕΙΣ· ίδια στιγμή = αμφίβολο
      newer := x.retrieved_utc > ofrom; amb := x.retrieved_utc = ofrom;
    end if;
    if newer and o.cor_n >= 5 then capped := capped + 1; newer := false; end if;
    if newer then
      update public.vf_obs v set rtype = x.rtype, ws = x.ws, wd = x.wd, wd_vrb = x.wd_vrb, wg = x.wg, pres = x.pres, pres_type = x.pres_type,
        report_utc = x.report_utc, receipt_utc = x.receipt_utc, receipt_seen_utc = null, raw = x.raw, is_cor = true, updated_utc = greatest(x.retrieved_utc, ofrom),
        loc = coalesce(x.loc, o.loc), cor_n = o.cor_n + 1,
        hist = coalesce(o.hist, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('rtype', o.rtype, 'ws', o.ws, 'wd', o.wd, 'wd_vrb', o.wd_vrb, 'wg', o.wg, 'pres', o.pres, 'pres_type', o.pres_type,
        'report_utc', o.report_utc, 'receipt_utc', o.receipt_utc, 'receipt_seen_utc', o.receipt_seen_utc, 'raw', o.raw, 'is_cor', o.is_cor, 'loc', o.loc,
        'applied', true, 'from', ofrom, 'until', greatest(x.retrieved_utc, ofrom)))   -- ποτέ until < from
      where v.station = x.station and v.t = x.t and v.src = x.src and v.sensor = x.sensor;
      cor := cor + 1;
    elsif (select count(*) from jsonb_array_elements(coalesce(o.hist, '[]'::jsonb)) e where not coalesce((e->>'applied')::boolean, false)) < 12 then
      -- διόρθωση που ΔΕΝ έγινε ενεργή (παλαιότερη, αμφίβολη ή πάνω από το όριο): δεν χάνεται, μένει στο ιστορικό με applied = false.
      -- Όριο 12 ΜΟΝΟ για αυτές· οι τιμές που υπήρξαν ενεργές (έως 5 + η αρχική) κρατιούνται πάντα.
      update public.vf_obs v set hist = coalesce(o.hist, '[]'::jsonb) || jsonb_build_array(jsonb_build_object('rtype', x.rtype, 'ws', x.ws, 'wd', x.wd, 'wd_vrb', x.wd_vrb, 'wg', x.wg, 'pres', x.pres, 'pres_type', x.pres_type,
        'report_utc', x.report_utc, 'receipt_utc', x.receipt_utc, 'raw', x.raw, 'is_cor', x.is_cor, 'loc', x.loc,
        'applied', false, 'amb', amb, 'seen', x.retrieved_utc))
      where v.station = x.station and v.t = x.t and v.src = x.src and v.sensor = x.sensor;
      held := held + 1;
    else over := over + 1;   -- γέμισε ο χώρος των μη ενεργών: αυτή η έκδοση ΔΕΝ κρατήθηκε → ο συλλέκτης το γράφει στην κατάσταση
    end if;
  end loop;
  return jsonb_build_object('inserted', ins, 'corrected', cor, 'moved', moved, 'by_src', bys, 'held', held, 'capped', capped, 'hist_overflow', over);
end $$;

revoke all on function public.vf_store_obs(jsonb) from public, anon, authenticated;
grant execute on function public.vf_store_obs(jsonb) to service_role;
