/* m-wave-tell (Μ8.36): πόσα κελιά του 1 km ταιριάζουν με μία αναφορά κύματος. Συνθετικοί καιροί, ίδιος καιρός μέσα στην περιοχή 0,1°.
   node tools/wave_tell_kanon.mjs → πίνακας. Καμία κλήση δικτύου. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), g = { Math, Uint8Array, Int32Array, Float64Array, atob, isFinite, Infinity, Array, parseInt, String, JSON };
g.window = g; vm.createContext(g); vm.runInContext(fs.readFileSync(path.join(R, 'seastate-core.js'), 'utf8'), g); const S = g.AlkyonSeaCore;
const LO = [0, 0.5, 1, 1.5], HI = [0.5, 1, 1.5, 99], cls = v => v < 0.5 ? 0 : v <= 1 ? 1 : 2, ver = (v, h) => h === 4 ? 'n' : LO[h] > 0 && v < 0.7 * LO[h] ? 'l' : HI[h] < 99 && v > 1.3 * HI[h] ? 'h' : 's';
const areas = {}; let N = 0;
for (const k of S.MAN) { const t = S.decodeTile(JSON.parse(fs.readFileSync(path.join(R, 'cx_' + k + '.json'), 'utf8')));
  for (let r = 0; r < t.h; r++) for (let c = 0; c < t.w; c++) { const q = t.idx[r * t.w + c]; if (q < 0) continue; const la = t.lat1 - (r + 0.5) * 0.01, lo = t.lon0 + (c + 0.5) * 0.01, a = Math.floor(la * 10 + 1e-6) + ',' + Math.floor(lo * 10 + 1e-6); (areas[a] = areas[a] || []).push({ t, k: q }); N++; } }
const W = []; for (const dir of [0, 45, 90, 135, 180, 225, 270, 315]) for (const [kn, sw] of [[6, 0.3], [12, 0.8], [20, 1.5]]) W.push({ windKn: kn, windDir: dir, dur: 12, wwH: kn * 0.05, wwDir: dir, wwPer: 4, swH: sw, swDir: (dir + 30) % 360, swPer: 7, wvDir: (dir + 15) % 360, per: 6, open: Math.round(Math.hypot(kn * 0.05, sw) * 10) / 10 });
const out = { 'κλάση': [], 'κλάση + κρίση': [], 'μόνο κρίση': [], 'χωρίς «εδώ» και κρίση': [] };
for (const a of Object.values(areas)) for (const w of W) { const v = a.map(c => S.spot(c, w)), use = v.filter(x => !x.breaking).map(x => Math.round(x.spot * 100) / 100);
  for (const s of use) { out['κλάση'].push(use.filter(x => cls(x) === cls(s)).length); let m1 = 1e9, m2 = 1e9;
    for (let h = 0; h < 4; h++) { m1 = Math.min(m1, use.filter(x => cls(x) === cls(s) && ver(x, h) === ver(s, h)).length); m2 = Math.min(m2, use.filter(x => ver(x, h) === ver(s, h)).length); }
    out['κλάση + κρίση'].push(m1); out['μόνο κρίση'].push(m2); out['χωρίς «εδώ» και κρίση'].push(use.length); } }
console.log('κελιά', N, '· καιροί', W.length, '· περιοχές', Object.keys(areas).length);
for (const [k, a] of Object.entries(out)) { a.sort((x, y) => x - y); console.log(k.padEnd(24), 'διάμεσος', a[a.length >> 1], '· 5ο', a[Math.floor(a.length * 0.05)], '· <10:', (100 * a.filter(x => x < 10).length / a.length).toFixed(1) + ' %'); }
