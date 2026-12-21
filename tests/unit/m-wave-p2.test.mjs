/* m-wave-p2 (Κύμα, μετά τη Φάση 1Β): συλλέκτης «vf-collect» έκδοση vf6 = η λίστα «μετά την έναρξη» (P2) του 5ου ελέγχου του ChatGPT
   + ποιος server του Open-Meteo κλήθηκε (Dinos 21/12/2026 14:31 «Ναι» στο brief claude/alkyon-wave-obs-sources-and-p2-brief-2026-12-21.md).
   Κάθε test με [p2:…] αποτυγχάνει στο main 432ab0e (vf5). Κάθε test με [r2:…] αποτυγχάνει στο bf6657d (1ος έλεγχος ChatGPT 21/12 14:48 «όχι ακόμη»,
   2ος γύρος Dinos 14:57 «Ναι προχώρα»). Κάθε test με [r3:…] αποτυγχάνει στο 48e3a54 (2ος έλεγχος ChatGPT ~15:30 «όχι ακόμη»). ΔΕΝ έχει γίνει merge / SQL στην παραγωγή / deploy.
   Ψεύτικο Open-Meteo και ψεύτικο PostgREST (tests/unit/vf-world.mjs)· τίποτα δεν βγαίνει στο δίκτυο. Η βάση ελέγχεται στο tests/sql/wave-verif-p2.test.sql. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT } from './harness.mjs';
import { SRC, V, H, RUN, AV, T1, ENV, res, hourIso, M, world, runOf, fcOf, NP, DOM, ob } from './vf-world.mjs';

const Q = 15 * 60e3, S = f => fs.readFileSync(path.join(ROOT, 'sql', f), 'utf8');
const P2 = S('2026-12-21-wave-verif-p2.sql'), RB = S('2026-12-21-wave-verif-p2-rollback.sql'), BASE = S('2026-12-20-wave-verif.sql');
const fnBody = (t, name) => { const i = t.indexOf('create or replace function public.' + name + '('); return i < 0 ? null : t.slice(i, t.indexOf('end $$;', i) + 7); };
/* μία απάντηση ενός σημείου, όπως τη δίνει το Marine API */
const one = (pt, vals, extra = {}) => ({ latitude: pt.lat, longitude: pt.lon, hourly_units: { time: 'iso8601', wave_height: 'm', wave_period: 's' },
  hourly: { time: vals.map((_, i) => hourIso(RUN + i * H)), wave_height: vals, ...extra } });

test('[p2:1] τιμή που δεν είναι ούτε null ούτε αριθμός ("0.5", false) = «invalid», ποτέ «χωρίς κάλυψη» και ποτέ μετατροπή σε αριθμό', async () => {
  const m = M('ecmwf_wam025'), pt = V.POINTS.find(p => p.id === 38), m1 = { ...m, hz: 3 };
  assert.equal(V.rowsFor(m1, pt, one(pt, ['0.5', '0.6', false, '0.7']), RUN, 1, RUN + 99 * H).why, 'invalid', 'ο πάροχος έστειλε κάτι: δεν είναι κενό κελί');
  assert.equal(V.rowsFor(m1, pt, one(pt, [null, null, null, null]), RUN, 1, RUN + 99 * H).why, 'empty', 'πραγματικά null μένει «empty»');
  const q = V.rowsFor(m1, pt, one(pt, [0.5, '0.6', true, 0.8]), RUN, 1, RUN + 99 * H); assert.equal(q.has, true);
  assert.deepEqual(q.rows[0].vals, [50, null, null, 80], 'το κείμενο "0.6" ΔΕΝ γίνεται 60'); assert.equal(q.rows[0].n_valid, 2); assert.equal(q.rows[0].n_exp, 4);
  /* μέσα από όλο το task: σημείο «χωρίς κάλυψη» (38) που ξαφνικά στέλνει κείμενο δεν περνά ως nocover */
  const w = world({ only: ['ecmwf_wam025'] }), F0 = w.F;
  w.F = async (u, o) => { const r = await F0(u, o); if (!/\/v1\/marine\?/.test(String(u))) return r; const j = await r.json(); const i = V.POINTS.filter(p => p.kind === 'sea').findIndex(p => p.id === 38);
    for (const k of Object.keys(j[i].hourly)) if (k !== 'time') j[i].hourly[k] = j[i].hourly[k].map(() => '1.2'); return res(j); };
  w.nul.ecmwf_wam025 = {}; const r = await w.run(T1); assert.match(r.j.models.ecmwf_wam025, /^partial 9\/10 estimated$/); assert.ok(runOf(w, 'ecmwf_wam025').info.miss.includes('38:invalid')); assert.deepEqual(runOf(w, 'ecmwf_wam025').info.nocover, []);
  assert.equal(fcOf(w, 'ecmwf_wam025', 38, 10), undefined);
});

test('[p2:2] «old run» (ο πάροχος έχει μείνει πάνω από 47 ώρες πίσω) δεν είναι καθαρή επιτυχία· τα υπόλοιπα μοντέλα γράφονται κανονικά', async () => {
  const w = world(); w.meta.ecmwf_ifs = { run: RUN - 60 * H, av: RUN - 54 * H, end: RUN + 100 * H, res: 3600 };
  const r = await w.run(T1); assert.equal(r.j.models.ecmwf_ifs, 'old run'); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} exact`); assert.equal(runOf(w, 'ecmwf_ifs', RUN - 60 * H), undefined);
  assert.equal(w.state.get('vf-fc').last_ok, undefined, 'η εκτέλεση δεν καταγράφεται ως καθαρή'); assert.equal(w.state.get('vf-fc').info.models.ecmwf_ifs, 'old run');
  const w2 = world(); await w2.run(T1); assert.ok(w2.state.get('vf-fc').last_ok, 'χωρίς παλιό run η ίδια εκτέλεση είναι καθαρή');
});

test('[p2:3] METAR: το receiptTime (πότε το παρέλαβε ο πάροχος) γράφεται χωριστά από ώρα παρατήρησης, ώρα αναφοράς και δική μας λήψη', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), t = Date.parse('2026-12-20T12:50:00Z') / 1000, base = { obsTime: t, wdir: 60, wspd: 8, lat: 34.875, lon: 33.625 };
  const R = a => V.metarRows(a, now).rows.map(x => x.receipt_utc);
  assert.deepEqual(R([{ ...base, icaoId: 'LCLK', receiptTime: '2026-12-20 12:54:10' }, { ...base, icaoId: 'LCPH', receiptTime: '2026-12-20T12:55:00Z' }, { ...base, icaoId: 'LCRA' },
    { ...base, icaoId: 'LCEN', receiptTime: 'σκουπίδια' }, { ...base, icaoId: 'LCGK', receiptTime: '2026-12-20 14:30:00' }]),
    ['2026-12-20T12:54:10.000Z', '2026-12-20T12:55:00.000Z', null, null, null], 'χωρίς ζώνη = UTC· ISO· λείπει· δεν διαβάζεται· στο μέλλον ως προς τη λήψη μας → null');
  /* [r2:P1.4] η ώρα παραλαβής ορίζει τη σειρά των διορθώσεων: ούτε 5′ στο μέλλον δεν γίνεται δεκτή (η ανοχή των 10′ ισχύει μόνο για την ώρα παρατήρησης) */
  const fut = V.metarRows([{ ...base, icaoId: 'LCLK', receiptTime: new Date(now + 5 * 60e3).toISOString() }, { ...base, icaoId: 'LCPH', receiptTime: new Date(now).toISOString() }], now);
  assert.deepEqual(fut.rows.map(x => x.receipt_utc), [null, new Date(now).toISOString()]); assert.equal(fut.rcFuture, 1);
  const w = world(); w.metar = [{ ...base, icaoId: 'LCLK', reportTime: '2026-12-20 13:00:00', receiptTime: '2026-12-20 12:54:10', rawOb: 'METAR LCLK 201250Z 06008KT' }];
  w.dom = DOM('2026-12-20 15:10', ob('Wind Speed (10m)', 5, 'Knots')); await w.run(now, 'obs');
  const a = w.obs.get('LCLK|2026-12-20T12:50:00.000Z|METAR|'); assert.deepEqual([a.t, a.report_utc, a.receipt_utc, a.retrieved_utc], ['2026-12-20T12:50:00.000Z', '2026-12-20T13:00:00.000Z', '2026-12-20T12:54:10.000Z', new Date(now).toISOString()]);
  assert.equal(w.obs.get('LCLK|2026-12-20T13:10:00.000Z|DoM|').receipt_utc, null, 'το ΤΜ δεν δίνει ώρα παραλαβής');
  assert.match(P2, /add column if not exists receipt_utc timestamptz/); assert.match(P2, /\(r->>'receipt_utc'\)::timestamptz as receipt_utc/);
});

test('[p2:4] πηγή που απαντά μόνο με μετρήσεις που έχουμε ήδη: μετριέται από εκτέλεση σε εκτέλεση και μετά από όριο γίνεται «stuck» (όχι καθαρή επιτυχία)· lag = σταθμοί με παλιά μέτρηση', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), w = world(), T = 10 * 60e3, cy = ms => new Date(ms + 2 * H).toISOString().slice(0, 16).replace('T', ' ');
  const metar = [{ icaoId: 'LCLK', obsTime: (now - 20 * 60e3) / 1000, wspd: 5, wdir: 10, lat: 34.87, lon: 33.62 }]; w.metar = metar;
  let r; for (let k = 0; k <= V.QUIET_MAX.METAR; k++) { w.dom = DOM(cy(now + k * T - 2 * 60e3), ob('Wind Speed (10m)', 2 + k, 'Knots')); r = await w.run(now + k * T, 'obs');
    assert.equal(r.status, 200); assert.equal(r.j.quiet.METAR, k, 'εκτέλεση ' + k); assert.equal(r.j.quiet.DoM, 0);
    if (k < V.QUIET_MAX.METAR) { assert.equal(r.j.stuck, undefined); assert.ok(w.state.get('vf-obs').last_ok === new Date(now + k * T).toISOString(), 'κάτω από το όριο η εκτέλεση μένει καθαρή (' + k + ')'); } }
  assert.deepEqual(r.j.stuck, ['METAR']); assert.notEqual(w.state.get('vf-obs').last_ok, new Date(now + V.QUIET_MAX.METAR * T).toISOString(), 'στο όριο δεν γράφεται καθαρή επιτυχία');
  assert.equal(r.j.src.METAR, 1, 'η πηγή «απαντά» κανονικά: μόνο ο μετρητής την πιάνει'); assert.equal(r.j.lag.METAR, 1, 'ο σταθμός έχει μέτρηση παλαιότερη από 100′'); assert.equal(r.j.lag.DoM, 0);
  assert.equal(V.QUIET_MAX.METAR, 12); assert.equal(V.QUIET_MAX.DoM, 6);
  /* πηγή με σφάλμα: ο μετρητής της δεν αλλάζει (το σφάλμα φαίνεται ήδη ανά πηγή) */
  const k1 = V.QUIET_MAX.METAR + 1; w.metarStatus = 503; w.dom = DOM(cy(now + k1 * T), ob('Wind Speed (10m)', 1, 'Knots')); r = await w.run(now + k1 * T, 'obs'); assert.equal(r.j.quiet.METAR, V.QUIET_MAX.METAR); assert.match(String(r.j.src.METAR), /^error/);
  /* νέο δελτίο → μηδενίζει */
  w.metarStatus = 200; w.metar = [{ ...metar[0], obsTime: (now + k1 * T) / 1000 }]; w.dom = DOM(cy(now + (k1 + 1) * T), ob('Wind Speed (10m)', 3, 'Knots')); r = await w.run(now + (k1 + 1) * T, 'obs');
  assert.equal(r.j.quiet.METAR, 0); assert.equal(r.j.stuck, undefined); assert.equal(w.state.get('vf-obs').last_ok, new Date(now + (k1 + 1) * T).toISOString());
  /* με την παλιά συνάρτηση της βάσης (πριν από το sql …-p2) δεν μετριέται τίποτα και τίποτα δεν σπάει· ούτε αν δεν διαβάζεται η προηγούμενη κατάσταση */
  const w2 = world(); w2.oldSql = true; w2.stateFail = true; w2.metar = metar; w2.dom = DOM(cy(now), ob('Wind Speed (10m)', 2, 'Knots'));
  for (let k = 0; k < 3; k++) r = await w2.run(now + k * T, 'obs'); assert.equal(r.status, 200); assert.deepEqual(r.j.quiet, {}); assert.equal(r.j.stuck, undefined); assert.equal(w2.obs.size, 3);
  /* «κολλημένος» αισθητήρας (ίδιος άνεμος, νέες ώρες): σημαίνεται στη βάση (rep), δεν απορρίπτεται */
  assert.match(P2, /add column if not exists rep smallint not null default 0/); assert.match(P2, /then least\(pv\.rep \+ 1, 30000\) else 0 end/); assert.match(P2, /'by_src', bys, 'held', held, 'capped', capped, 'hist_overflow', over\)/);
  assert.match(P2, /x\.t - pv\.t <= interval '3 hours' and pv\.loc is not distinct from x\.loc/, '[r2:P1.2] το rep μηδενίζει σε κενό ή αλλαγή θέσης');
});

test('[p2:5] δεύτερο διορθωμένο METAR (COR) αντικαθιστά το πρώτο· ό,τι αντικαθίσταται μένει στο ιστορικό· κανονικό δελτίο ποτέ δεν αντικαθιστά διορθωμένο', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), t = Date.parse('2026-12-20T12:50:00Z') / 1000, K = 'LCLK|2026-12-20T12:50:00.000Z|METAR|', T = 10 * 60e3;
  const mk = (ws, raw, rc) => [{ icaoId: 'LCLK', obsTime: t, wdir: 60, wspd: ws, rawOb: raw, receiptTime: rc, lat: 34.875, lon: 33.625 }];
  const w = world(); w.dom = DOM('2026-12-20 15:10', ob('Wind Speed (10m)', 5, 'Knots'));
  w.metar = mk(3, 'METAR LCLK 201250Z 06003KT', '2026-12-20 12:52:00'); await w.run(now, 'obs'); const first = w.obs.get(K).retrieved_utc;
  w.metar = mk(10, 'METAR COR LCLK 201250Z 06010KT', '2026-12-20 13:25:00'); let r = await w.run(now + T, 'obs'); assert.equal(r.j.corrected, 1);
  r = await w.run(now + 2 * T, 'obs'); assert.equal(r.j.corrected, 0, 'το ίδιο διορθωμένο δελτίο ξανά δεν αλλάζει τίποτα');
  w.metar = mk(12, 'METAR COR LCLK 201250Z 06012KT', '2026-12-20 13:45:00'); r = await w.run(now + 3 * T, 'obs'); assert.equal(r.j.corrected, 1, 'δεύτερη διόρθωση');
  let o = w.obs.get(K); assert.deepEqual([o.ws, o.is_cor, o.cor_n, o.retrieved_utc, o.receipt_utc], [120, true, 2, first, '2026-12-20T13:45:00.000Z']); assert.deepEqual(o.hist.map(h => [h.ws, h.is_cor, h.applied]), [[30, false, true], [100, true, true]]);
  w.metar = mk(3, 'METAR LCLK 201250Z 06003KT', '2026-12-20 12:52:00'); r = await w.run(now + 4 * T, 'obs'); assert.equal(r.j.corrected, 0); assert.equal(w.obs.get(K).ws, 120, 'το κανονικό δελτίο δεν σβήνει διόρθωση');
  w.metar = mk(10, 'METAR COR LCLK 201250Z 06010KT', '2026-12-20 13:25:00'); r = await w.run(now + 5 * T, 'obs'); assert.equal(r.j.corrected, 0); assert.equal(w.obs.get(K).ws, 120, 'παλαιότερη διόρθωση δεν σβήνει νεότερη');
  /* τι γινόταν ως τώρα (και τι θα γίνει αν ο vf6 ανέβει ΠΡΙΝ από το sql …-p2): η δεύτερη διόρθωση χάνεται */
  const w2 = world(); w2.oldSql = true; w2.dom = w.dom; w2.metar = mk(10, 'METAR COR LCLK 201250Z 06010KT'); await w2.run(now, 'obs'); w2.metar = mk(12, 'METAR COR LCLK 201250Z 06012KT'); r = await w2.run(now + T, 'obs'); assert.equal(w2.obs.get(K).ws, 100);
  assert.match(P2, /cor_n = o\.cor_n \+ 1/); assert.match(P2, /hist = coalesce\(o\.hist, '\[\]'::jsonb\) \|\| jsonb_build_array\(/);
});

test('[p2:6] παρατεταμένο «noid»: μετριέται ανά μοντέλο από εκτέλεση σε εκτέλεση, μένει όσο το μοντέλο δεν ξαναζητείται, και μετά από 4 ώρες γράφει alert· σωστή αρίθμηση το σβήνει', async () => {
  const w = world({ only: ['icon_global'] }); w.order = 'noid'; let r;
  for (let k = 0; k < V.MAX_TRIES; k++) { r = await w.run(T1 + k * Q); assert.deepEqual(Object.keys(r.j.noid).sort(), ['icon_global:land', 'icon_global:sea']); assert.equal(r.j.noid['icon_global:sea'].n, k + 1); assert.equal(r.j.noid['icon_global:land'].since, new Date(T1).toISOString()); assert.equal(r.j.alert, undefined); }
  assert.ok(runOf(w, 'icon_global').info.err.some(e => / noid$/.test(e))); assert.equal(w.fc.size, 0, 'χωρίς αρίθμηση δεν γράφεται τίποτα (όπως και πριν)');
  r = await w.run(T1 + 8 * Q); assert.match(r.j.models.icon_global, /^gave up/); assert.equal(r.j.noid['icon_global:sea'].n, V.MAX_TRIES, 'το μοντέλο δεν ζητήθηκε: ο μετρητής μένει'); assert.equal(r.j.alert, undefined, 'πριν από τις 4 ώρες όχι alert');
  r = await w.run(T1 + V.NOID_WARN_MS + Q); assert.equal(r.j.alert, 'noid icon_global:land,icon_global:sea'); assert.equal(w.state.get('vf-fc').info.alert, 'noid icon_global:land,icon_global:sea'); assert.equal(w.state.get('vf-fc').last_ok, undefined);
  /* νέο run με σωστή αρίθμηση → σβήνει */
  w.order = null; const run2 = RUN + 6 * H; w.meta.dwd_icon = { run: run2, av: run2 + 5 * H, end: run2 + 400 * H, res: 3600 };
  r = await w.run(run2 + 5 * H + 11 * 60e3); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} exact`); assert.equal(r.j.noid, undefined); assert.equal(r.j.alert, undefined);
  /* ένα μεμονωμένο «noid» που διορθώθηκε στην επόμενη προσπάθεια δεν αφήνει τίποτα πίσω */
  const w2 = world({ only: ['icon_global'] }); w2.order = 'noid'; r = await w2.run(T1); assert.equal(r.j.noid['icon_global:sea'].n, 1); w2.order = null; r = await w2.run(T1 + Q); assert.equal(r.j.noid, undefined); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} exact`);
  /* αν δεν διαβάζεται η προηγούμενη κατάσταση, η συλλογή συνεχίζει κανονικά */
  const w3 = world({ only: ['icon_global'] }); w3.stateFail = true; r = await w3.run(T1); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} exact`);
  assert.equal(V.NOID_WARN_MS, 4 * H); assert.ok(!/resend|sendPush|fcm|apns|mailto/i.test(SRC), 'μόνο εγγραφή στην κατάσταση: ο συλλέκτης δεν στέλνει ειδοποιήσεις');
});

test('[p2:7] γράφεται ποιος server του Open-Meteo κλήθηκε (customer / free / custom) στην απάντηση και σε κάθε run· το κλειδί πουθενά', async () => {
  const w = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); let r = await w.run(T1, 'fc', { ...ENV, OM_KEY: 'SECRETKEY' });
  assert.equal(r.j.om, 'customer'); assert.equal(runOf(w, 'ecmwf_ifs').info.host, 'customer'); assert.equal(runOf(w, 'meteofrance_wave').info.host, 'customer'); assert.equal(w.state.get('vf-fc').info.om, 'customer');
  assert.ok(!JSON.stringify([r.j, w.runs, [...w.fc.values()], [...w.state.values()]]).includes('SECRETKEY'));
  const w2 = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); r = await w2.run(T1); assert.equal(r.j.om, 'free'); assert.equal(runOf(w2, 'ecmwf_ifs').info.host, 'free'); assert.equal(runOf(w2, 'meteofrance_wave').info.host, 'free');
  const w3 = world({ only: ['ecmwf_ifs', 'meteofrance_wave'] }); await w3.run(T1, 'fc', { ...ENV, OM_KEY: 'K', SR_HOST: 'customer-other' });
  assert.equal(runOf(w3, 'ecmwf_ifs').info.host, 'custom', 'Single Runs από host που ρυθμίστηκε με το χέρι'); assert.equal(runOf(w3, 'meteofrance_wave').info.host, 'customer');
  assert.deepEqual([V.omHost('', 's'), V.omHost('k', 'f'), V.omHost('k', 's', 'x'), V.omHost('', 'f', 'x')], ['free', 'customer', 'custom', 'free']);
});

test('[p2] vf6: αποτύπωμα build· το migration μόνο προσθέτει· η αναίρεση επαναφέρει ΑΚΡΙΒΩΣ την παλιά vf_store_obs· δεν αγγίζει τίποτα εκτός Κύματος', async () => {
  assert.equal(V.ALG, 'vf7'); const fp = execFileSync('python3', ['tools/edge-build.py', 'vf-collect-index.ts'], { cwd: ROOT }).toString().trim(); assert.match(fp, /^[0-9a-f]{12}$/); assert.notEqual(fp, '2a32b8499b1b');
  const up = P2.replace(/^--.*$/gm, '');
  assert.equal((up.match(/alter table public\.vf_obs add column if not exists/g) || []).length, 5); assert.ok(!/\bdrop\b|\bdelete\b|\btruncate\b|update public\.vf_(?!obs v set)/i.test(up), 'το migration δεν σβήνει και δεν αλλάζει καμία υπάρχουσα γραμμή');
  assert.ok(!/vf_store_run|vf_fc|vf_runs|cron\./.test(up), 'δεν αγγίζει προγνώσεις ούτε jobs'); assert.match(up, /revoke all on function public\.vf_store_obs\(jsonb\) from public, anon, authenticated/); assert.match(up, /grant execute on function public\.vf_store_obs\(jsonb\) to service_role/);
  assert.equal(fnBody(RB, 'vf_store_obs'), fnBody(BASE, 'vf_store_obs'), 'η αναίρεση έχει την ίδια ακριβώς συνάρτηση με το 2026-12-20'); assert.notEqual(fnBody(P2, 'vf_store_obs'), fnBody(BASE, 'vf_store_obs'));
  assert.ok(!/drop column|drop table|delete from|alter table/i.test(RB.replace(/^--.*$/gm, '')), '[r2:P1.5] η αναίρεση ΔΕΝ σβήνει τις νέες στήλες: το ιστορικό διορθώσεων μένει');
  const sh = fs.readFileSync(path.join(ROOT, 'tests/sql/run.sh'), 'utf8'); assert.match(sh, /wave-verif-p2\.sql[\s\S]*wave-verif-p2\.test\.sql[\s\S]*wave-verif-p2-rollback\.sql[\s\S]*wave-verif-p2\.sql/);
  assert.ok(!/quick-processor|safety_trips|notify\(/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')));
  assert.equal(V.POINTS.length, 26); assert.equal(V.MODELS.length, 11, 'σημεία και μοντέλα όπως στο vf5');
});

test('[r2:P0.1][r2:P0.2] διορθώσεις METAR: ό,τι έχουμε ήδη δει δεν ξαναγυρίζει και δεν τρώει το όριο· αχρονολόγητη δεν εκτοπίζει χρονολογημένη· δύο στην ίδια παρτίδα = ίδιο αποτέλεσμα σε κάθε σειρά', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), t = Date.parse('2026-12-20T12:50:00Z') / 1000, K = 'LCLK|2026-12-20T12:50:00.000Z|METAR|', T = 10 * 60e3;
  const mk = (ws, raw, rc, id = 'LCLK') => ({ icaoId: id, obsTime: t, wdir: 60, wspd: ws, rawOb: raw, ...(rc ? { receiptTime: '2026-12-20 ' + rc } : {}), lat: 34.875, lon: 33.625 });
  const w = world(); w.dom = DOM('2026-12-20 15:10', ob('Wind Speed (10m)', 5, 'Knots')); let r, k = 0; const send = async a => { w.metar = a; r = await w.run(now + (k++) * T, 'obs'); return r.j; };
  /* το σενάριο του ChatGPT: Original 09:01 → B 09:02 → C 09:03 → B χωρίς ώρα → C → B χωρίς ώρα → D 09:07 */
  await send([mk(1, 'METAR LCLK 201250Z 06001KT', '12:51:00')]); await send([mk(2, 'METAR COR LCLK 201250Z 06002KT', '12:52:00')]); await send([mk(3, 'METAR COR LCLK 201250Z 06003KT', '12:53:00')]);
  assert.equal((await send([mk(2, 'METAR COR LCLK 201250Z 06002KT')])).corrected, 0); assert.equal((await send([mk(3, 'METAR COR LCLK 201250Z 06003KT', '12:53:00')])).corrected, 0); assert.equal((await send([mk(2, 'METAR COR LCLK 201250Z 06002KT')])).corrected, 0);
  assert.equal(w.obs.get(K).cor_n, 2, 'οι επανεμφανίσεις δεν μετρούν'); assert.equal((await send([mk(4, 'METAR COR LCLK 201250Z 06004KT', '12:57:00')])).corrected, 1);
  assert.deepEqual([w.obs.get(K).ws, w.obs.get(K).cor_n], [40, 3], 'καταλήγει στο νεότερο (D)'); assert.deepEqual(w.obs.get(K).hist.map(h => [h.ws, h.applied]), [[10, true], [20, true], [30, true]]);
  /* νέο κείμενο ΧΩΡΙΣ ώρα παραλαβής δεν εκτοπίζει το χρονολογημένο· ίδια ώρα με άλλο κείμενο = αμφίβολο· και τα δύο μένουν στο ιστορικό ως «δεν εφαρμόστηκε» */
  let j = await send([mk(5, 'METAR COR LCLK 201250Z 06005KT')]); assert.deepEqual([j.corrected, j.cor_held], [0, 1]); j = await send([mk(6, 'METAR COR LCLK 201250Z 06006KT', '12:57:00')]); assert.deepEqual([j.corrected, j.cor_held], [0, 1]);
  assert.equal(w.obs.get(K).ws, 40); assert.deepEqual(w.obs.get(K).hist.filter(h => !h.applied).map(h => h.ws), [50, 60]);
  /* δύο διορθώσεις στην ίδια παρτίδα, και στις δύο σειρές */
  const B = mk(2, 'METAR COR LCLK 201250Z 06002KT', '12:52:00'), C = mk(3, 'METAR COR LCLK 201250Z 06003KT', '12:53:00'), out = [];
  for (const batch of [[B, C], [C, B]]) { const x = world(); x.dom = w.dom; x.metar = batch; const rr = await x.run(now, 'obs'); const o = x.obs.get(K); out.push([o.ws, o.cor_n, o.hist.map(h => h.ws), rr.j.stored, rr.j.corrected]); }
  assert.deepEqual(out[0], [30, 1, [20], 3, 1]); assert.deepEqual(out[1], out[0], 'η σειρά μέσα στην παρτίδα δεν αλλάζει το αποτέλεσμα, και η άλλη διόρθωση δεν χάνεται');
  /* όριο 5: η 6η διόρθωση δεν γίνεται ενεργή, μένει στο ιστορικό, και η εκτέλεση ΔΕΝ είναι καθαρή */
  const y = world(); y.dom = w.dom; let rr; for (let i = 0; i <= 6; i++) { y.metar = [mk(10 + i, (i ? 'METAR COR' : 'METAR') + ' LCLK 201250Z 060' + (10 + i) + 'KT', '13:0' + i + ':00')]; rr = await y.run(now + i * T, 'obs'); if (i === 5) assert.ok(y.state.get('vf-obs').last_ok === new Date(now + 5 * T).toISOString()); }
  assert.deepEqual([y.obs.get(K).ws, y.obs.get(K).cor_n, rr.j.cor_capped], [150, 5, 1]); assert.notEqual(y.state.get('vf-obs').last_ok, new Date(now + 6 * T).toISOString(), 'εξάντληση ορίου = διαγνωστικό συμβάν');
  assert.match(P2, /elsif o\.receipt_utc is not null then newer := false;/); assert.match(P2, /newer := x\.receipt_utc > o\.receipt_utc; amb := x\.receipt_utc = o\.receipt_utc;/); assert.match(P2, /if x\.receipt_utc is null or exists \(select 1 from jsonb_array_elements\(o\.hist\) e where e->>'raw' = x\.raw and \(e->>'receipt_utc'\) is not null\) then continue; end if;/);
  assert.match(P2, /order by 1, 2, 3, 4, coalesce\(\(r->>'is_cor'\)::boolean, false\), \(r->>'receipt_utc'\)::timestamptz nulls first/); assert.match(P2, /'is_cor', o\.is_cor, 'loc', o\.loc,\s+'applied', true, 'from', ofrom, 'until', greatest\(x\.retrieved_utc, ofrom\)/, '[r2:P1.1] το ιστορικό κρατά την προηγούμενη θέση· [r3:P1.1] ποτέ until < from'); assert.match(P2, /'receipt_utc', o\.receipt_utc, 'receipt_seen_utc', o\.receipt_seen_utc, 'raw', o\.raw/, '[r3+]');
});

test('[r2:P1.3] «noid» ανά μοντέλο ΚΑΙ ομάδα σημείων: η επιτυχία της ξηράς δεν σβήνει το πρόβλημα της θάλασσας, ούτε ένα 503 της ίδιας ομάδας', async () => {
  const w = world({ only: ['icon_global'] }), F0 = w.F; let mode = 'noid';
  w.F = async (u, o) => { const r = await F0(u, o); if (!/\/v1\/forecast\?/.test(String(u)) || !String(u).includes('cell_selection=sea')) return r;
    if (mode === '503') return res({ error: true }, 503); if (mode === 'ok') return r; const j = await r.json(); j.forEach(x => { delete x.location_id; }); return res(j); };
  let r = await w.run(T1); assert.deepEqual(Object.keys(r.j.noid), ['icon_global:sea']); assert.equal(r.j.noid['icon_global:sea'].n, 1); assert.match(r.j.models.icon_global, /^partial 16\/26/);
  mode = '503'; r = await w.run(T1 + Q); assert.equal(r.j.noid['icon_global:sea'].n, 1, 'η θάλασσα δεν αποδείχθηκε ότι επανήλθε: ο μετρητής μένει (στο bf6657d σβηνόταν)'); assert.equal(r.j.noid['icon_global:sea'].since, new Date(T1).toISOString());
  mode = 'noid'; r = await w.run(T1 + 2 * Q); assert.equal(r.j.noid['icon_global:sea'].n, 2); assert.equal(r.j.noid['icon_global:land'], undefined);
  mode = 'ok'; r = await w.run(T1 + 3 * Q); assert.equal(r.j.noid, undefined); assert.equal(r.j.models.icon_global, `ok ${NP}/${NP} exact`);
});

test('[r3:P0.2][r3:P1.1][r3:P1.2] η ώρα παραλαβής που έρχεται αργότερα συμπληρώνεται ή ξανακρίνει· αχρονολόγητες διορθώσεις κατά τη δική μας λήψη· όριο μη ενεργών με overflow· [r3:P0.1] κλείδωμα', async () => {
  const now = Date.parse('2026-12-20T13:22:00Z'), t = Date.parse('2026-12-20T12:50:00Z') / 1000, K = 'LCLK|2026-12-20T12:50:00.000Z|METAR|', T = 10 * 60e3, C = 'METAR COR LCLK 201250Z 06003KT', B = 'METAR COR LCLK 201250Z 06002KT';
  const mk = (ws, raw, rc) => ({ icaoId: 'LCLK', obsTime: t, wdir: 60, wspd: ws, rawOb: raw, ...(rc ? { receiptTime: '2026-12-20 ' + rc } : {}), lat: 34.875, lon: 33.625 });
  const mkW = () => { const w = world(); w.dom = DOM('2026-12-20 15:10', ob('Wind Speed (10m)', 5, 'Knots')); let k = 0; w.send = async a => { w.metar = a; return (await w.run(now + (k++) * T, 'obs')).j; }; return w; };
  /* Α: C χωρίς ώρα → C με ώρα 12:53 (συμπληρώνεται, δεν μετρά) → B 12:52 (παλαιότερο) δεν το εκτοπίζει */
  let w = mkW(); await w.send([mk(3, C)]); let j = await w.send([mk(3, C, '12:53:00')]); assert.equal(j.corrected, 0); assert.deepEqual([w.obs.get(K).receipt_utc, w.obs.get(K).receipt_seen_utc, w.obs.get(K).cor_n], ['2026-12-20T12:53:00.000Z', new Date(now + T).toISOString(), 0]);
  j = await w.send([mk(2, B, '12:52:00')]); assert.deepEqual([j.corrected, j.cor_held, w.obs.get(K).ws], [0, 1, 30], 'στο 48e3a54 το παλαιότερο B εκτόπιζε το C');
  /* [r3+] το ιστορικό μιας τιμής που αντικαθίσταται κρατά και το πότε μάθαμε την ώρα παραλαβής της */
  j = await w.send([mk(4, 'METAR COR LCLK 201250Z 06004KT', '12:58:00')]); assert.equal(j.corrected, 1); assert.equal(w.obs.get(K).hist.find(h => h.applied).receipt_seen_utc, new Date(now + T).toISOString()); assert.equal(w.obs.get(K).receipt_seen_utc, null);
  /* Β: C 12:53 → B χωρίς ώρα (δεν εφαρμόζεται) → B με ώρα 12:55 (ξανακρίνεται, γίνεται ενεργό) → B ξανά (αγνοείται) */
  w = mkW(); await w.send([mk(3, C, '12:53:00')]); j = await w.send([mk(2, B)]); assert.equal(j.cor_held, 1); j = await w.send([mk(2, B, '12:55:00')]); assert.equal(j.corrected, 1);
  assert.deepEqual([w.obs.get(K).ws, w.obs.get(K).cor_n, w.obs.get(K).hist.map(h => [h.ws, h.applied, !!h.rejudged])], [20, 1, [[20, false, true], [30, true, false]]], 'η παλιά εγγραφή «δεν εφαρμόστηκε» μένει, με το πότε ξανακρίθηκε'); j = await w.send([mk(2, B, '12:55:00')]); assert.deepEqual([j.corrected, j.cor_held], [0, undefined]);
  /* P1.1: δύο αχρονολόγητες στην ίδια παρτίδα (ίδια στιγμή λήψης) = αμφίβολο: η δεύτερη δεν γίνεται ενεργή· αργότερη λήψη αντικαθιστά· κανένα διάστημα ανάποδο */
  w = mkW(); j = await w.send([mk(3, C), mk(2, B)]); assert.deepEqual([j.stored, j.corrected, j.cor_held], [3, 0, 1]); assert.equal(w.obs.get(K).hist[0].amb, true); const first = w.obs.get(K).ws;
  j = await w.send([mk(4, 'METAR COR LCLK 201250Z 06004KT')]); assert.equal(j.corrected, 1); assert.equal(w.obs.get(K).ws, 40); const ap = w.obs.get(K).hist.find(h => h.applied); assert.equal(ap.ws, first); assert.ok(ap.until >= ap.from);
  /* P1.2: 12 μη ενεργές χωράνε, η 13η → overflow και όχι καθαρή εκτέλεση· νεότερη χρονολογημένη εφαρμόζεται κανονικά */
  w = mkW(); await w.send([mk(1, 'METAR COR LCLK 201250Z 06001KT', '12:51:00')]); for (let i = 1; i <= 12; i++) j = await w.send([mk(10 + i, 'METAR COR LCLK 201250Z 060' + (10 + i) + 'KT')]);
  assert.equal(j.cor_held, 1); assert.equal(w.obs.get(K).hist.length, 12); j = await w.send([mk(30, 'METAR COR LCLK 201250Z 06030KT')]); assert.deepEqual([j.cor_overflow, j.cor_held], [1, undefined]); assert.equal(w.obs.get(K).hist.length, 12);
  assert.notEqual(w.state.get('vf-obs').last_ok, w.state.get('vf-obs').last_try, 'overflow = διαγνωστικό συμβάν'); j = await w.send([mk(40, 'METAR COR LCLK 201250Z 06040KT', '13:20:00')]); assert.equal(j.corrected, 1); assert.equal(w.obs.get(K).hist.length, 13);
  assert.match(P2, /begin\s+--[^\n]*\n\s+--[^\n]*\n\s+perform pg_advisory_xact_lock\(741100, 2\);\s+for s in select/, '[r3:P0.1] το κλείδωμα πριν από τους σταθμούς'); assert.match(P2, /on conflict \(station, t, src, sensor\) do nothing;\s+get diagnostics nrow = row_count;/);
  assert.match(P2, /newer := x\.retrieved_utc > ofrom; amb := x\.retrieved_utc = ofrom;/); assert.match(P2, /set receipt_utc = x\.receipt_utc, receipt_seen_utc = x\.retrieved_utc/);
  assert.match(fs.readFileSync(path.join(ROOT, 'tests/sql/run.sh'), 'utf8'), /two concurrent calls with the same new observation both succeed/);
});
