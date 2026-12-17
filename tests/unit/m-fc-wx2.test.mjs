// m-fc-wx2 (Dinos 17/12/2026 14:25 «Ναι»): Ανάλυση › Καιρός — ζώνη «πιθανή καταιγίδα», βροχή mm/ώρα + ομίχλη, Θερμ. αέρα, ομάδες επιλογών, κάρτα εξόδου
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const ctx = { self: {}, console }; ctx.self = ctx; vm.createContext(ctx);
for (const f of ['score-config.js', 'score-config2.js', 'score-core.js', 'forecast.js']) { try { vm.runInContext(R(f), ctx); } catch (e) { if (f === 'forecast.js') throw e; } }
const FV = R('v4/forecast-view.js'), PC = R('v4/pwchart.js'), CSS = R('v4/refine.css');
const fn = name => { const i = FV.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = FV.indexOf('{', i); for (; j < FV.length; j++) { if (FV[j] === '{') d++; else if (FV[j] === '}' && --d === 0) break; } return FV.slice(i, j + 1); };
const sb = { window: { PFwx: ctx.PFwx }, B: { pad: n => String(n).padStart(2, '0') }, Date, Object };
vm.createContext(sb); vm.runInContext(fn('rainRuns') + ';' + fn('wxBands') + ';this.rainRuns=rainRuns;this.wxBands=wxBands;', sb);
const H = (o) => Object.assign({ hr: 12, mm: 0, rain: 0, code: 1, vis: 20000, cape: 0 }, o);

test('δεδομένα: 8 πεδία ακόμα στην ίδια κλήση Open-Meteo, ίδιο κλειδί cache, παλιά αποθήκευση χωρίς wx:1 ξαναζητείται', () => {
  for (const k of ['weather_code', 'visibility', 'temperature_2m', 'apparent_temperature', 'cape', 'rain', 'showers', 'precipitation_probability'])
    assert.ok(/hourly=pressure_msl[^&']*/.exec(FV)[0].includes(k), k);
  assert.ok(FV.includes("key='alkyon-fcpress4'"), 'ίδιο κλειδί');
  assert.ok(FV.includes('c.v&&c.v.wx===1) return Promise.resolve(c.v)') && FV.includes('var v={pts:out,now:now,wx:1}'));
  assert.ok(/code:nn\(H\.weather_code,i\),vis:nn\(H\.visibility,i\)/.test(FV), 'ίδια ονόματα με τις ώρες του forecast.js (PFwx)');
});

test('ChatGPT P0: ξεχωριστά διαστήματα βροχής δεν ενώνονται («13–15, 17–21»)', () => {
  const hs = [H({ hr: 13, mm: 1, rain: 70 }), H({ hr: 14, mm: 1, rain: 70 }), H({ hr: 15 }), H({ hr: 16 }), H({ hr: 17, mm: 3, rain: 80 }), H({ hr: 18, mm: 9, rain: 80 }), H({ hr: 19, mm: 2, rain: 80 }), H({ hr: 20, mm: 1, rain: 80 })];
  assert.equal(sb.rainRuns(hs), '13–15, 17–21');
  assert.equal(sb.rainRuns([H({ hr: 23, mm: 1, rain: 50 })]), '23–00', 'μετά τα μεσάνυχτα');
  assert.equal(sb.rainRuns([H({ hr: 1, mm: 3, rain: 20 })]), '', 'πιθανότητα < 30% → όχι βροχή');
});

test('ζώνη καταιγίδας: κεχριμπαρί· κόκκινη μόνο με CAPE > 800 μέσα στην έξοδο (παράθυρο + 2 ώρες)', () => {
  const t0 = Date.parse('2026-12-17T00:00:00Z'), P = (hr, o) => Object.assign({ t: t0 + hr * 3600000 }, H(o));
  const pts = [P(10), P(11, { code: 95, cape: 1200 }), P(12, { code: 95, cape: 1200 }), P(13), P(20, { code: 95, cape: 1500 }), P(21)];
  const fc = { tz: 0, days: [{ date: '2026-12-17', win: { s: 6, e: 9 } }] };
  const b = sb.wxBands(pts, fc);
  assert.equal(b.length, 2); assert.equal(b[0].red, true, '11–12 μέσα στο 06–09 + 2 ώρες → κόκκινη'); assert.equal(b[1].red, false, '20:00 εκτός εξόδου → κεχριμπαρί');
  assert.equal(b[0].a, pts[1].t - 1800000); assert.equal(b[0].b, pts[2].t + 1800000);
  assert.equal(sb.wxBands([P(11, { code: 95, cape: 600 })], fc)[0].red, false, 'CAPE ≤ 800 → κεχριμπαρί');
  assert.equal(sb.wxBands([P(11, { code: 80 })], fc).length, 0, 'όχι 95/96/99 → καμία ζώνη');
});

test('γράφημα: τα νέα μόνο με cfg.wx (Πρόγνωση)· το γράφημα του ψαριού όπως πριν', () => {
  assert.ok(FV.includes('B.pwChart(pts,{wx:true,storm:bands,'));
  assert.ok(PC.includes('var WXM=!!cfg.wx') && PC.includes("if(WXM&&LY.air&&hasT) strips.push('air')") && PC.includes("else if(k==='sky'&&WXM)"));
  assert.ok(PC.includes("else if(k==='sky'){ var cw=(W-Lm-R)/(n-1); pts.forEach("), 'η παλιά λωρίδα «σύννεφα · βροχή» μένει για το ψάρι');
  const BW = R('bitewx.js'); assert.ok(!/cfg0[^;]*wx:true/.test(BW) && !BW.includes('storm:'), 'το ψάρι δεν στέλνει wx/storm');
  assert.ok(PC.includes("[[2.5,'2,5'],[7.6,'7,6']]"), 'γραμμές 2,5 και 7,6');
  assert.ok(PC.includes("PX.isFog(q)") && PC.includes("'< 200 m':q.vis<500?'< 500 m':'< 1 km'"), 'ομίχλη: ίδιος κανόνας για διαγράμμιση και κείμενο');
});

test('επιλογές: 12, «Θερμ. αέρα» κλειστή, 3 ομάδες, η σειρά των κουμπιών ίδια με το νέο στο τέλος', () => {
  assert.ok(FV.includes("['sky','Σύννεφα/βροχή/ομίχλη','Cloud/rain/fog'],['air','Θερμ. αέρα','Air temp.']];"));
  assert.ok(FV.includes('sst:0,cur:0,sky:0,air:0}'));
  assert.ok(FV.includes("[T('Καιρός','Weather'),['press','wind','wshift','pw','air']],[T('Θάλασσα','Sea'),['wave','tide','sst','cur']],[T('Ουρανός','Sky'),['sky','dn','moon']]"));
  assert.ok(FV.includes("FCLKEY='alkyon-v4-fclayers'"), 'ίδιο κλειδί ρυθμίσεων');
});

test('κάρτα εξόδου: «αισθ.» μόνο όταν το δείχνουν και οι Ημέρες (≤ 10° ή ≥ 35°)· γράμματα ≥ 12 px', () => {
  const ex = fn('exitWx'); assert.ok(ex.includes('fl.cold<=10||fl.hot>=X.C.hot'));
  assert.ok(FV.includes('WXT.cold<=10||WXT.hot>=WX.C.hot'), 'ίδιος κανόνας στις Ημέρες');
  assert.ok(ex.includes('if(!bits.length) return null'), 'μόνο όταν υπάρχει κάτι');
  const sec = CSS.slice(CSS.indexOf('/* m-fc-wx2 (17/12/2026)'));
  for (const m of sec.matchAll(/(?:font-size:|font:\s*\d+\s+)(\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 12, m[0]);
});

test('Ημέρες (Dinos 15:38 «Ναι»): το chip και το φύλλο βροχής δεν ενώνουν ξεχωριστά διαστήματα', () => {
  assert.ok(FV.includes('var rRng=function(f){ var rs=WX&&W?WX.runs(whs,WX.isRain):[];'));
  assert.ok(FV.includes("rainTx=WXR.inW?'💧 '+rRng(") && FV.includes('+rRng(rngT)+'), 'chip και φύλλο');
  assert.ok(!FV.includes("hh(WXR.inW.first.hr)+'–'+hh((WXR.inW.last.hr+1)%24)"), 'όχι πρώτο–τελευταίο');
});
