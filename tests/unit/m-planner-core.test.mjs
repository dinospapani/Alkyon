// m-planner-core (31/12/2026): ο υπολογισμός του Trip Planner. Η κρίση τρέχει με τις ΠΡΑΓΜΑΤΙΚΕΣ συναρτήσεις των waveat.js, trip.js, extras.js, όχι με αντίγραφα.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), CORE = src('v4/plannercore.js'), WA = src('v4/waveat.js'), TR = src('v4/trip.js'), EX = src('v4/extras.js');
const cut = (s, re) => { const m = s.match(re); assert.ok(m, String(re)); return m[0]; };
const P = new Function('var window={};' + CORE + ';return window.AlkyonPlanner;')();
const D = new Function('var B={};' + [cut(WA, /^B\.limMiss=.*$/m), cut(WA, /^B\.limNear=[\s\S]*?return best; \};/m), cut(WA, /^B\.nearWv=.*$/m), cut(EX, /^var BFT=.*$/m), cut(EX, /^function bftDown.*$/m), cut(EX, /^B\.nightLims=.*$/m), cut(TR, /^var STORM=95;.*$/m), cut(TR, /^function stormCode\(.*$/m), cut(TR, /^function stormScan\(.*$/m), cut(TR, /^function stormNear\(.*$/m)].join('\n') + ';return Object.assign(B,{stormScan,stormNear});')();
const J = P.make(D), M = 60000, H = 3600000, CY = () => 120, at = (d, t) => P.clock(d, t, CY).ms, hm = ms => ms == null ? null : new Date(ms + 120 * M).toISOString().slice(5, 16).replace('T', ' ');
const LIM = { wind: 16, gust: 24, wave: 0.9 }, SP = { lat: 34.7, lon: 32.4, name: 'Κρυφό' };
/* το P0 παράδειγμα: σημείο 2/1 00:25, θάλασσα 35′, ετοιμασία 20′, δρόμος 40′ */
const base = (o = {}) => Object.assign({ id: 'p1', start: { k: 'home' }, boat: { at: 'trailer' }, out: [{ k: 'drive', min: 40, trailer: true }], prep: 20, stages: [{ id: 'a', spot: SP, tech: 'eging', sea: { min: 35 }, stay: 180, gear: [] }], back: { min: 35 }, land: 20, home: [{ k: 'drive', min: 40, trailer: true }], anchor: { k: 'arrive', ms: at('2027-01-02', '00:25') }, remind: null }, o);
const T = p => { const t = P.timeline(p); assert.equal(t.ok, true, JSON.stringify(t.err)); return t; };
const row = (from, n, o = {}, per = {}) => Array.from({ length: n }, (_, i) => Object.assign({ ms: from + i * H, wind: 6, gust: 9, wave: 0.3, waveOff: 0.3, code: 1 }, o, per[i] || {}));
const NOW = at('2027-01-01', '20:00'), C = (o = {}) => Object.assign({ lims: LIM, boat: true, now: NOW }, o), S = (h, a = NOW - 10 * M) => ({ hours: h, at: a }), D0 = at('2027-01-01', '18:00');
const seaIds = t => t.segs.filter(s => s.k === 'sea').map(s => s.id), WX = (t, h = row(D0, 24), o = {}) => Object.assign({ port: S(h), spots: Object.fromEntries(t.segs.filter(s => s.k === 'stay').map(s => [s.stage, S(h)])), sea: Object.fromEntries(seaIds(t).map(i => [i, [S(h)]])) }, o);
const routed = (o = {}) => base(Object.assign({ stages: [{ id: 'a', spot: SP, sea: { min: 35, nav: 'route' }, stay: 180 }], back: { min: 35, nav: 'route' } }, o));

test('P0: σημείο 2/1 00:25 → έξοδος 1/1 23:50, από το σπίτι 22:50· υπενθύμιση μόνο αν ζητηθεί: 45′ → 22:05', () => {
  const a = T(base()); assert.equal(hm(a.exit), '01-01 23:50'); assert.equal(hm(a.atPort), '01-01 23:30'); assert.equal(hm(a.leave), '01-01 22:50'); assert.deepEqual(a.remind, { at: null, why: 'off' });
  assert.equal(hm(T(base({ remind: 45 })).remind.at), '01-01 22:05'); assert.equal(hm(T(base({ remind: 0 })).remind.at), '01-01 22:50');
  assert.deepEqual([hm(a.ret), hm(a.end)], ['01-02 04:00', '01-02 05:00']);
});
test('P0: Σχέδιο Β +20′ δρόμος: προεπισκόπηση δεν αλλάζει τίποτα· αποδοχή → 22:30, υπενθύμιση 21:45, μία μόνο', () => {
  const s = P.save(null, base({ remind: 45 }), NOW), was = JSON.stringify(s.doc), B2 = base({ remind: 45, out: [{ k: 'drive', min: 60, trailer: true }] }), pv = P.preview(s.doc, B2, NOW);
  assert.equal(JSON.stringify(s.doc), was); assert.equal(pv.fx, undefined); assert.equal(pv.diff.leave, -20); assert.equal(pv.diff.exit, 0); assert.equal(hm(pv.T.leave), '01-01 22:30');
  const a = P.accept(s.doc, pv, NOW); assert.equal(a.ok, true); assert.equal(hm(P.timeline(a.doc.plan).leave), '01-01 22:30');
  const live = new Map(); for (const f of [...s.fx, ...a.fx]) f.k === 'remind-set' ? live.set(f.id, f.at) : live.delete(f.id); assert.equal(live.size, 1); assert.equal(hm([...live.values()][0]), '01-01 21:45');
  const again = P.accept(a.doc, pv, NOW); assert.equal(again.ok, false); assert.equal(again.why, 'changed'); assert.deepEqual(again.fx, []);
  assert.equal(P.preview(s.doc, B2, at('2027-01-01', '22:40')).late, true);
});
test('P0: αποθήκευση, προεπισκόπηση, αποδοχή, κλείσιμο: μόνο υπενθύμιση, ποτέ Έναρξη ή επαφή· μετά την Έναρξη το σχέδιο δεν αλλάζει', () => {
  const s = P.save(null, base({ remind: 45 }), NOW), pv = P.preview(s.doc, base({ remind: 45, prep: 30 }), NOW), a = P.accept(s.doc, pv, NOW), g = P.close(a.doc, 'started');
  for (const f of [...s.fx, ...a.fx, ...g.fx]) assert.match(f.k, /^remind-(set|cancel)$/); assert.deepEqual(g.fx.map(f => f.k), ['remind-cancel']);
  assert.equal(P.save(g.doc, base(), NOW).why, 'started'); assert.equal(P.preview(g.doc, base(), NOW).why, 'started'); assert.equal(P.accept(g.doc, Object.assign({}, pv, { base: g.doc.rev }), NOW).ok, false);
  assert.doesNotMatch(CORE.replace(/\/\*[\s\S]*?\*\//g, ''), /safety|contact|\barm\b|fetch\(|Date\.now|document|LocalNotif|setTimeout|localStorage/);
  const d = P.startDraft(a.doc); assert.deepEqual(Object.keys(d).sort(), ['durMin', 'gear', 'lat', 'lon', 'name', 'plan', 'tech']); assert.equal(d.durMin, 250); assert.equal(P.startDraft(g.doc), null);
  assert.deepEqual(P.save(null, base({ remind: 45 }), at('2027-01-01', '22:10')).fx.map(f => f.k), ['remind-cancel'], 'υπενθύμιση που πέρασε δεν μπαίνει');
});
test('P0: χωρίς Σπίτι ή με άγνωστο δρόμο καμία ώρα αναχώρησης και καμία υπενθύμιση· η έξοδος από το λιμάνι μένει', () => {
  for (const o of [{ start: null, out: [], home: [] }, { start: null, out: [{ k: 'drive', min: 40, trailer: true }] }, { out: [], home: [] }, { out: [{ k: 'drive', min: null, trailer: true }] }, { out: [{ k: 'drive', min: 40, trailer: true }, { k: 'stop', what: 'fuel', min: null }] }]) {
    const t = T(base(Object.assign({ remind: 45 }, o))); assert.equal(t.leave, null, JSON.stringify(o)); assert.deepEqual(t.remind, { at: null, why: 'noleave' }); assert.equal(hm(t.exit), '01-01 23:50'); }
  assert.equal(T(base({ prep: null })).leave, null); assert.equal(hm(T(base({ prep: null })).exit), '01-01 23:50');
  const m = T(base({ start: { k: 'marina' }, boat: { at: 'marina' }, out: [], home: [], remind: 45 })); assert.equal(m.leave, null); assert.equal(m.remind.why, 'atboat'); assert.equal(hm(m.atPort), '01-01 23:30');
});
test('δρόμος: πρώτα ως τη βάρκα χωρίς τρέιλερ, μετά με τρέιλερ, στάσεις με διάρκεια· λάθος σειρά δεν περνά', () => {
  const out = [{ k: 'drive', min: 15, trailer: false }, { k: 'stop', what: 'hitch', min: 10 }, { k: 'drive', min: 30, trailer: true }, { k: 'stop', what: 'fuel', min: 10 }, { k: 'stop', what: 'kiosk', min: 5 }, { k: 'drive', min: 10, trailer: true }], pk = { boat: { at: 'parking' }, home: [{ k: 'drive', min: 40, trailer: true }] };
  assert.equal(hm(T(base(Object.assign({ out }, pk))).leave), '01-01 22:10');
  const err = o => P.timeline(base(o)).err.join();
  assert.match(err(Object.assign({}, pk, { out: [{ k: 'drive', min: 40, trailer: true }] })), /to-boat-missing/); assert.match(err(Object.assign({}, pk, { out: [{ k: 'drive', min: 40 }] })), /trailer-missing/);
  assert.match(err(Object.assign({}, pk, { out: [out[2], out[0]] })), /trailer-order/); assert.match(err({ boat: { at: 'marina' } }), /trailer-marina/); assert.match(err({ out: [{ k: 'drive', min: 40 }] }), /trailer-missing/);
  assert.match(err({ stages: [] }), /stages/); assert.match(err({ anchor: null }), /anchor/); assert.match(err({ stages: [{ id: 'a', spot: { lat: 99, lon: 1 } }] }), /spot:0/);
  assert.deepEqual(P.driveOf(55, { min: 40 }, true), { min: 55, src: 'user' }); assert.deepEqual(P.driveOf(null, { min: 40 }, true), { min: 40, src: 'est', carOnly: true }); assert.equal(P.driveOf(null, null).min, null); assert.equal(P.driveOf(0, { min: 40 }).min, 0);
});
test('θάλασσα: ευθεία δεν δίνει χρόνο· χωρίς χειρότερο χρόνο μπαίνει +20 %, και η έξοδος «το αργότερο» βγαίνει από αυτόν', () => {
  assert.equal(P.seaTime({ kind: 'straight', nm: 5, kn: 15 }).min, null); assert.equal(P.seaTime({}).why, 'noroute'); assert.equal(P.seaTime({ kind: 'route', nm: 5, kn: 0 }).min, null); assert.equal(P.seaTime({ kind: 'route', nm: 5, kn: 15 }).min, 20); assert.equal(P.seaTime({ user: 35, kind: 'straight' }).min, 35);
  const t = T(base()); assert.equal(hm(t.exitBy), '01-01 23:43'); assert.equal(hm(t.leaveBy), '01-01 22:43'); assert.equal(t.retBy - t.ret, 7 * M);
  assert.equal(hm(T(base({ stages: [{ id: 'a', spot: SP, sea: { min: 35, hi: 60 }, stay: 180 }] })).exitBy), '01-01 23:25');
  const u = T(base({ stages: [{ id: 'a', spot: SP, sea: { min: null }, stay: 180 }] })); assert.equal(u.exit, null); assert.equal(u.leave, null); assert.equal(hm(u.ret), '01-02 04:00');
});
test('πολλές τεχνικές στη σειρά, και άγκυρα έξοδος ή επιστροφή', () => {
  const st = [{ id: 'sq', spot: SP, tech: 'eging', sea: { min: 35 }, stay: 120 }, { id: 'jig', spot: SP, tech: 'live', sea: { min: 15 }, stay: 90 }, { id: 'tr', spot: SP, tech: 'troll', sea: { min: 25 }, stay: 60 }], t = T(base({ stages: st })), s = i => t.segs.find(x => x.id === i);
  assert.equal(hm(s('stay:jig').from), '01-02 02:40'); assert.equal(hm(s('stay:tr').from), '01-02 04:35'); assert.equal(hm(t.ret), '01-02 06:10');
  assert.equal(T(base({ stages: st, anchor: { k: 'return', ms: t.ret } })).exit, t.exit); assert.equal(T(base({ stages: st, anchor: { k: 'exit', ms: t.exit } })).ret, t.ret);
  assert.match(P.timeline(base({ stages: [st[0], st[0]] })).err.join(), /stageid/);
});
test('ώρα: αλλαγή μέρας, άκυρη μέρα, αλλαγή ώρας (δεν υπάρχει / δύο φορές), ζώνη μισής ώρας', () => {
  const Z = ms => ms >= Date.UTC(2027, 2, 28, 1) && ms < Date.UTC(2027, 9, 31, 1) ? 180 : 120;
  assert.equal(P.clock('2027-03-28', '03:30', Z).kind, 'skipped'); assert.equal(P.clock('2027-10-31', '03:30', Z).kind, 'twice'); assert.equal(P.clock('2027-03-28', '05:00', Z).ms, Date.UTC(2027, 2, 28, 2)); assert.equal(P.clock('2027-02-30', '05:00', Z), null); assert.equal(P.clock('2027-01-01', '24:00', Z), null);
  const d = P.days(['2027-03-27', '2027-03-28', '2027-03-29'], '03:30', Z, () => ({ st: 'within' })); assert.deepEqual(d.map(x => x.r.st), ['within', 'unknown', 'within']);
  const h = row(Date.UTC(2027, 0, 1, 0, 30), 24), r = J.span({ hours: h, at: NOW }, Date.UTC(2027, 0, 1, 5), Date.UTC(2027, 0, 1, 7), C()); assert.equal(r.st, 'within');
});
test('κρίση: μέσα / εκτός / άγνωστο. Λείπει κάτι → ποτέ «μέσα»· γνωστή υπέρβαση κερδίζει το «λείπει»', () => {
  const f = at('2027-01-01', '20:00'), t = f + 3 * H, q = (o, per, c, a) => J.span(S(row(D0, 12, o, per), a), f, t, C(c));
  assert.equal(q().st, 'within'); for (const k of ['wind', 'gust', 'code']) for (const v of [null, undefined, NaN]) assert.equal(q({}, { 3: { [k]: v } }).st, 'unknown', k);
  assert.equal(q({}, { 3: { wave: null, waveOff: null } }).st, 'unknown'); const o = q({}, { 3: { wave: null, waveOff: null, gust: 30 } }); assert.equal(o.st, 'over'); assert.ok(o.why.includes('wave')); assert.equal(o.over.k, 'gust');
  assert.equal(q({}, {}, { lims: null }).st, 'unknown'); assert.equal(q({}, {}, { lims: { wind: 16, gust: 0, wave: 1 } }).st, 'unknown'); assert.equal(q({}, {}, {}, NOW - 4 * H).st, 'unknown'); assert.equal(q({}, {}, {}, NOW + H).st, 'unknown'); assert.equal(q({}, {}, {}, null).st, 'unknown'); assert.equal(q({ gust: 30 }, {}, {}, NOW - 9 * H).st, 'over');
  assert.equal(J.span(null, f, t, C()).st, 'unknown'); assert.equal(J.span(S([]), f, t, C()).st, 'unknown'); assert.equal(J.span(S(row(D0, 4)), f, t, C()).st, 'unknown', 'η πρόγνωση τελειώνει νωρίς'); assert.equal(J.span(S(row(D0, 12).filter((_, i) => i !== 3)), f, t, C()).st, 'unknown', 'λείπει ώρα στη μέση');
  assert.equal(q({}, { 3: { code: 95 } }).over.k, 'storm'); const e = q({ wind: 16 }); assert.equal(e.st, 'within'); assert.equal(e.near.k, 'wind', 'ίσο με το όριο = κοντά'); assert.equal(q({ wind: 12.8 }).near, null); assert.equal(q({ wind: 13 }).near.k, 'wind');
  assert.equal(q({ wave: 0.3, waveOff: 1.1 }).st, 'over', 'από σκάφος μετρά το ανοιχτό'); assert.equal(q({ wave: 0.3, waveOff: 1.1 }, {}, { boat: false }).st, 'within'); assert.equal(q({ wave: null, waveOff: null }, {}, { lake: true, boat: false }).st, 'within');
  const n = { night: () => true, nightStrict: true }; assert.equal(q({ wind: 15 }, {}, n).st, 'over'); assert.equal(q({ wind: 15 }, {}, { night: () => true }).st, 'within');
});
test('όλη η έξοδος: λιμάνι χωριστά στην έξοδο και στην επιστροφή + 15′, χειρότερη τιμή, καταιγίδα ως 3 ώρες μετά', () => {
  const t = T(routed()), r = J.trip(t, WX(t), C()); assert.equal(r.points.st, 'within'); assert.equal(r.trip.st, 'within'); assert.equal(r.route, 'all');
  const i = Math.floor((t.ret - D0) / H), port = per => J.trip(t, WX(t, undefined, { port: S(row(D0, 24, {}, per)) }), C());
  const b = port({ [i]: { waveOff: 1.1 } }); assert.equal(b.points.st, 'over'); assert.equal(b.points.by, 'return'); assert.equal(b.points.worst.wave.v, 1.1); assert.equal(b.points.worst.wave.id, 'return'); assert.equal(port({ 5: { gust: 40 } }).points.by, 'exit');
  const e = T(routed({ anchor: { k: 'return', ms: at('2027-01-02', '03:50') } })), k = Math.floor((at('2027-01-02', '04:00') - D0) / H); assert.equal(J.trip(e, WX(e, undefined, { port: S(row(D0, 24, {}, { [k]: { wind: 30 } })) }), C()).points.st, 'over', 'η ώρα μέσα στα +15′ μετρά');
  const s = port({ [i + 2]: { code: 95 } }); assert.equal(s.points.st, 'within'); assert.equal(s.points.near.k, 'storm'); assert.equal(port({ [i + 5]: { code: 95 } }).points.near, null); assert.equal(port({ [i + 2]: { code: null } }).points.st, 'unknown'); assert.equal(J.trip(t, WX(t, row(D0, i + 2)), C()).points.st, 'unknown');
});
test('χωρίς υπολογισμένη διαδρομή η έξοδος μένει άγνωστη, κι ας είναι τα σημεία μέσα', () => {
  const t = T(base()), r = J.trip(t, WX(t), C()); assert.equal(r.points.st, 'within'); assert.equal(r.trip.st, 'unknown'); assert.equal(r.route, 'none'); assert.ok(r.trip.why.includes('route'));
  const u = T(routed()), w = WX(u); delete w.sea.back; const p = J.trip(u, w, C()); assert.equal(p.route, 'part'); assert.equal(p.trip.st, 'unknown'); w.sea.back = [S(row(D0, 24, { wind: 20 }))]; assert.equal(J.trip(u, w, C()).trip.st, 'over'); assert.equal(J.trip(u, w, C()).points.st, 'within');
  const x = T(base({ stages: [{ id: 'a', spot: SP, sea: { min: null }, stay: 60 }] })); assert.equal(J.trip(x, WX(x), C()).points.st, 'unknown'); assert.equal(J.trip({ ok: false }, {}, C()).trip.st, 'unknown');
});
test('ίδια κρίση με την Έναρξη στα ίδια στοιχεία (πραγματικά vOver, limMiss, stormScan): το core ποτέ πιο χαλαρό', () => {
  const St = new Function('L', 'var tProf="boat",zP=null,VS={baseLimits:function(){return L;}};function frOn(){return false;}' + [cut(TR, /^var STORM=95;.*$/m), cut(TR, /^function stormCode\(.*$/m), cut(TR, /^ {2}function sBoat\(.*$/m), cut(TR, /^ {2}function vOv0\(.*$/m), cut(TR, /^ {2}function vOver\(.*$/m)].join('\n') + ';return vOver;')(LIM);
  let n = 0; const f = at('2027-01-01', '20:00'), due = f + 2 * H - 15 * M, ms = q => q.ms;
  for (const wind of [10, 16, 16.1, null]) for (const gust of [20, 24, 25, null]) for (const waveOff of [0.5, 0.9, 1, null]) for (const code of [1, 95, null]) { const hs = row(f, 2, { wind, gust, wave: waveOff, waveOff, code }), r = J.span({ hours: hs, at: NOW }, f, due + 15 * M, C()), over = hs.some(q => St(q, LIM)), mis = D.limMiss(hs, false), gap = D.stormScan(hs, ms, f, due + 15 * M).gap; n++;
    assert.equal(r.st === 'over', over, JSON.stringify([wind, gust, waveOff, code])); if (r.st === 'within') assert.ok(!mis && !gap); if (!over && (mis || gap)) assert.equal(r.st, 'unknown'); }
  assert.equal(n, 192); assert.equal(J.span({ hours: row(f, 2, { wave: 1.1, waveOff: 0.5 }), at: NOW }, f, f + H, C()).st, 'over', 'τοπικό πιο ψηλό από τα ανοιχτά: εδώ πιο αυστηρό');
  for (const k of ['limMiss', 'limNear', 'nearWv', 'stormScan', 'stormNear']) assert.throws(() => P.make(Object.assign({}, D, { [k]: null })), new RegExp(k));
});
test('Δείκτης: καλύτερο πλήρες δίωρο μέσα στην έξοδο (87,5 · 06–08), αλλιώς τίποτα', () => {
  const f = at('2027-01-02', '05:00'), h = [80, 86, 89, 84].map((score, i) => ({ ms: f + i * H, score })), b = P.best2(h, f, f + 4 * H); assert.equal(b.v, 87.5); assert.equal(hm(b.from), '01-02 06:00');
  assert.equal(P.best2(h, f, f + H), null); assert.equal(P.best2([h[0], h[2]], f, f + 4 * H), null); assert.equal(P.best2([h[0], { ms: f + H, score: null }], f, f + 4 * H), null); assert.equal(P.best2(h, f, f + 2 * H).v, 83);
});
test('«Πρότεινέ μου»: κατάσταση → οδήγηση → Δείκτης· χωρίς Σπίτι κατάσταση → Δείκτης· απαγορευμένο ποτέ', () => {
  const w = { st: 'within', near: null }, n = { st: 'within', near: { k: 'wind' } }, u = { st: 'unknown' }, o = { st: 'over' }, L = [{ id: 'ov', r: o, drive: 5, idx: 99 }, { id: 'far', r: w, drive: 45, idx: 82 }, { id: 'un', r: u, drive: 1, idx: 90 }, { id: 'nr', r: n, drive: 1, idx: 90 }, { id: 'close', r: w, drive: 10, idx: 78 }, { id: 'ban', r: w, drive: 1, idx: 99, banned: true }, { id: 'nodrive', r: w, drive: null, idx: 95 }];
  assert.deepEqual(P.suggest(L, true).list.map(x => x.id), ['close', 'far', 'nodrive', 'nr', 'un', 'ov']); assert.deepEqual(P.suggest(L, false).list.map(x => x.id), ['nodrive', 'far', 'close', 'nr', 'un', 'ov']); assert.equal(P.suggest(L, true).pick, 'close'); assert.equal(P.suggest(L, true).first, true);
  const z = P.suggest([L[3], L[2]], true); assert.equal(z.pick, null); assert.equal(P.suggest([L[1]], true).first, false);
  assert.equal(J.earlier(0, 6 * H, t => ({ st: t <= 4 * H ? 'within' : 'over' })).ret, 4 * H); assert.equal(J.earlier(0, 6 * H, t => ({ st: t < 2 * H ? 'within' : 'over' })), null);
});
test('λιμάνια: δεύτερο πάτημα βγάζει, κύκλος και σχέδιο μόνο ελεγμένες, αναίρεση, κλειστά ποτέ', () => {
  const A = [{ id: 'lat', lat: 35.04, lon: 32.39, verified: true }, { id: 'paf', lat: 34.75, lon: 32.41, verified: true }, { id: 'pha', lat: 34.736, lon: 32.44 }, { id: 'no', lat: 34.75, lon: 32.42, blocked: true, verified: true }];
  let s = P.tap(P.ports0(), A[2]); assert.deepEqual(s.ids, ['pha']); assert.deepEqual(P.tap(s, A[2]).ids, []); assert.equal(P.tap(s, A[3]), s);
  s = P.circle(s, A[1], 5, A); assert.deepEqual(s.ids, ['pha', 'paf']); const d = P.draw(s, [{ lat: 34, lon: 32 }, { lat: 36, lon: 32 }, { lat: 36, lon: 33 }, { lat: 34, lon: 33 }], A); assert.deepEqual(d.ids, ['pha', 'paf', 'lat']); assert.deepEqual(P.undo(d).ids, ['pha', 'paf']); assert.deepEqual(P.undo(P.undo(d)).ids, ['pha']);
  assert.equal(P.draw(s, [], A), s); assert.equal(P.draw(s, [A[0], A[1]], A), s); assert.equal(P.circle(s, null, 5, A), s); assert.equal(P.undo(P.ports0(['x'])).ids[0], 'x');
});
test('ράμπα και κόστος: άγνωστο δεν είναι 0 ούτε «δωρεάν»· ερωτηματολόγιο κλειστό χωρίς απόρρητο', () => {
  const g = (v, src = 'official', date = '2026-12') => P.ramp({ fee: { v, src, date } }).fee; assert.equal(g(5).v, 5); assert.equal(g(0).v, 0); assert.equal(g(0, 'user'), null); assert.equal(g(5, ''), null); assert.equal(g(5, 'official', ''), null); assert.equal(P.ramp(null).access, null);
  assert.deepEqual(P.cost({ road: 10, boat: null, ramp: 0 }), { known: 10, unknown: ['boat', 'bait'], total: null }); assert.equal(P.cost({ road: 10, boat: 20.5, ramp: 0, bait: 8 }).total, 38.5); assert.equal(P.cost({ road: -1, boat: 1, ramp: 1, bait: 1 }).total, null); assert.equal(P.roadCost(80, 10, null), null); assert.equal(P.roadCost(80, 10, 1.5), 12);
  const t = T(base()); assert.equal(P.boatCost(t, { burn: 30, price: 1.5 }), null); assert.ok(Math.abs(P.boatCost(t, { burn: 30, idle: 2, price: 1.5 }) - 61.5) < 1e-9); assert.equal(P.boatCost(T(base({ back: { min: null } })), { burn: 30, idle: 2, price: 1.5 }), null);
  const o = { privacy: true, signedIn: true, tripOn: false, mob: false }; assert.equal(P.surveyOpen(o), true); for (const k of Object.keys(o)) { assert.equal(P.surveyOpen(Object.assign({}, o, { [k]: undefined })), false, k); }
});
test('εξοπλισμός από όλες τις τεχνικές: αναλώσιμα αθροίζονται, «δεν ξέρουμε» όταν δεν υπάρχει απόθεμα', () => {
  const L = P.gearList([{ id: 'a', gear: [{ id: 'rod', n: 1 }, { id: 'lead', n: 2, use: 'once' }] }, { id: 'b', gear: [{ id: 'rod', n: 2 }, { id: 'lead', n: 3, use: 'once' }, { id: 'bait' }] }], id => ({ rod: 2, lead: 4 })[id] ?? null);
  assert.deepEqual(L.map(x => [x.id, x.n, x.st, x.miss]), [['rod', 2, 'have', undefined], ['lead', 5, 'short', 1], ['bait', 1, 'unknown', undefined]]);
});
test('P0 απόρρητο: το Σπίτι μένει στο κινητό, ανά λογαριασμό, έξω από SETS / SETK / S.home· ό,τι συγχρονίζεται δεν το μαρτυρά', () => {
  const m = {}, ls = { get: (k, d) => k in m ? m[k] : d, set: (k, v) => { m[k] = v; return true; } }; assert.equal(P.homeSet(ls, 'u1', { lat: 34.7754321, lon: 32.4212345, name: 'Σπίτι' }), true); assert.equal(P.homeGet(ls, 'u1').lat, 34.7754321); assert.equal(P.homeGet(ls, 'u2'), null); assert.deepEqual(Object.keys(m), [P.HOMEK]); P.homeDel(ls); assert.equal(P.homeGet(ls, 'u1'), null); assert.equal(P.homeSet(ls, 'u1', {}), false);
  const sets = cut(src('v4/store.js'), /^var SETS=\[.*?\];/m), setk = cut(src('v4/tackle-core.js'), /^var SETK=\[.*?\];/m); for (const k of [P.HOMEK, P.ROADK]) { assert.ok(!sets.includes(k)); assert.ok(!setk.includes(k)); } assert.doesNotMatch(CORE.replace(/\/\*[\s\S]*?\*\//g, ''), /S\.home|alkyon-smart/);
  const p = base({ start: { k: 'home', lat: 34.7754321 }, remind: 45 }), y = P.forSync(p), j = JSON.stringify(y); assert.doesNotMatch(j, /34\.7754321|"start"|"out"|"home"|"remind"|"leave"|drive/); assert.deepEqual(P.timeline(P.merge(y, P.forPhone(p))), P.timeline(p)); assert.equal(P.timeline(P.merge(y, null)).leave, null); assert.equal(P.timeline(P.merge(y, P.forPhone(base({ id: 'άλλο' })))).leave, null);
  assert.equal(P.coarse({ lat: 34.7754321, lon: 32.4212345 }, false), null); assert.equal(P.coarse({ lat: 34.7754321, lon: 32.4212345 }), null); assert.deepEqual(P.coarse({ lat: 34.7754321, lon: 32.4212345 }, true), { lat: 34.775, lon: 32.425, approx: true }); assert.deepEqual(P.coarse({ lat: 34.751, lon: 32.449 }, true), P.coarse({ lat: 34.799, lon: 32.401 }, true));
});
test('κοινοποίηση και αγαπημένα: ιδιωτικό σημείο δεν φεύγει· αγαπημένο δεν κρατά μέρα, καιρό ή παλιά κρίση', () => {
  const p = base({ stages: [{ id: 'a', spot: SP, stay: 60, sea: { min: 35 } }, { id: 'b', spot: { lat: 34.6, lon: 32.5, name: 'Λιμάνι', open: true }, stay: 60, sea: { min: 10 } }] }), h = P.forShare(p); assert.doesNotMatch(JSON.stringify(h), /Κρυφό|34\.7|"min"/); assert.deepEqual(h.stages[0].spot, { n: 1 }); assert.equal(h.stages[1].spot.name, 'Λιμάνι');
  const f = P.toFav(p); assert.doesNotMatch(JSON.stringify(f), /anchor|"id":"p1"|"st"/); const q = P.fromFav(f, 'p2', { k: 'arrive', ms: at('2027-01-09', '05:00') }, P.forPhone(p)), t = T(q); assert.equal(q.id, 'p2'); assert.equal(hm(t.arrive), '01-09 05:00'); assert.ok(t.leave != null); assert.equal(J.trip(t, WX(t), C()).points.st, 'unknown', 'η παλιά πρόγνωση δεν καλύπτει τη νέα μέρα'); assert.equal(T(P.fromFav(f, 'p3', q.anchor)).leave, null);
  const T0 = T(base()); assert.deepEqual(P.versus(T0, { exit: T0.exit + 12 * M, ret: T0.ret - 5 * M }), { exit: 12, arrive: null, ret: -5 });
});
test('ο χειρότερος χρόνος θάλασσας ανοίγει το διάστημα που κρίνεται (έξοδος, σημείο, επιστροφή)', () => {
  const t = T(routed({ stages: [{ id: 'a', spot: SP, sea: { min: 35, hi: 95, nav: 'route' }, stay: 180 }], back: { min: 35, hi: 100, nav: 'route' } })), hr = ms => Math.floor((ms - D0) / H), port = i => J.trip(t, WX(t, undefined, { port: S(row(D0, 24, {}, { [i]: { wind: 30 } })) }), C()).points;
  assert.ok(hr(t.exitBy) < hr(t.exit) && hr(t.retBy) > hr(t.ret)); assert.equal(port(hr(t.exitBy)).by, 'exit'); assert.equal(port(hr(t.retBy)).by, 'return');
  const u = T(routed({ anchor: { k: 'exit', ms: at('2027-01-01', '22:00') }, stages: [{ id: 'a', spot: SP, sea: { min: 30, hi: 90, nav: 'route' }, stay: 60 }] })); assert.equal(J.trip(u, WX(u, undefined, { spots: { a: S(row(D0, 24, {}, { 6: { wind: 30 } })) } }), C()).points.by, 'stay:a', 'αν αργήσει, είναι στο σημείο και στις 00:00');
});
test('κύκλος και σχέδιο δεν βάζουν ανεπιβεβαίωτη ράμπα· μισή ώρα στο τέλος δεν μετρά στον Δείκτη', () => {
  const A = [{ id: 'v', lat: 34.75, lon: 32.41, verified: true }, { id: 'n', lat: 34.74, lon: 32.42 }]; assert.deepEqual(P.circle(P.ports0(), A[0], 5, A).ids, ['v']); assert.deepEqual(P.draw(P.ports0(), [{ lat: 34, lon: 32 }, { lat: 36, lon: 32 }, { lat: 36, lon: 33 }, { lat: 34, lon: 33 }], A).ids, ['v']);
  assert.equal(P.best2([{ ms: 0, score: 80 }, { ms: H, score: 90 }], 0, 1.5 * H), null);
});
test('απομονωμένο: καμία σελίδα, κανένα SHELL και κανένα άλλο αρχείο δεν το φορτώνει ακόμη', () => {
  for (const f of ['v4/sw.js', 'v4/lazy.js', 'v4/index.html', 'index.html']) if (fs.existsSync(path.join(ROOT, f))) assert.doesNotMatch(src(f), /plannercore|AlkyonPlanner/, f);
});
