/* sect-a 1.14.226 (Πακέτο 3): Kd από την ορατότητα, φως με Kd, κανένας βαθμός δεν αλλάζει */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const lure = fs.readFileSync('v4/lure.js', 'utf8'); const B = {}; eval(lure.slice(lure.indexOf('B.lureLit=function'), lure.indexOf('var LITN')));
test('sect-a: B.lureLit — χωρίς kd ίδιο με πριν (0,08)· θολό νερό (μεγάλο Kd) → λιγότερο φως στο ίδιο βάθος', () => {
  const a = B.lureLit({ sunAlt: 30, cloud: 0, depth: 20 }), b = B.lureLit({ sunAlt: 30, cloud: 0, depth: 20, kd: 0.08 }), c = B.lureLit({ sunAlt: 30, cloud: 0, depth: 20, kd: 0.5 });
  assert.deepEqual(a, b); assert.ok(c.v < a.v - 2);
  const n0 = B.lureLit({ sunAlt: -20, moonAlt: 40, moonIll: 90, cloud: 0, depth: 5 }), n1 = B.lureLit({ sunAlt: -20, moonAlt: 40, moonIll: 90, cloud: 100, depth: 5 }), n2 = B.lureLit({ sunAlt: -20, moonAlt: -5, moonIll: 90, cloud: 0, depth: 5 });
  assert.ok(n0.v > n1.v && n1.v > n2.v, 'φεγγάρι > φεγγάρι με σύννεφα > χωρίς φεγγάρι');
});
test('sect-a: Kd = 1,5/ορατότητα (όπως clarity.js), με όρια· τα παλιά ψάρια δεν ξαναϋπολογίζονται', () => {
  const s = fs.readFileSync('v4/section.js', 'utf8'); assert.match(s, /function kdOf\(vis\)\{ return vis>0\?Math\.min\(1,Math\.max\(0\.03,1\.5\/vis\)\):0\.1; \}/);
  assert.match(fs.readFileSync('v4/lure-sug.js', 'utf8'), /kd:vis>0\?1\.5\/vis:null/);
});
test('sect-a: κανένας βαθμός (Δείκτης, βαθμός τόπου, Καλύτερα σημεία, Personal) δεν διαβάζει την Τομή', () => {
  for (const f of ['score-core.js', 'forecast.js', 'personal.js', 'v4/bestspot.js', 'v4/species-spots.js']) assert.ok(!/AK\.section|B\.section|sectsky|skyAt/.test(fs.readFileSync(f, 'utf8')), f);
});
test('sect-a: «Έπιασα εδώ» — θέση του ψαρά μόνο στα δικά σου δεδομένα (το friend_view και το catch_obs δεν τη στέλνουν)', () => {
  const bf = fs.readFileSync('v4/bite-form.js', 'utf8'); assert.match(bf, /rec\.from=\{lat:/); assert.match(bf, /opt\.from\?null:nearSpot/);
  assert.ok(!/from/.test(fs.readFileSync('v4/contrib.js', 'utf8').match(/var CK=\[[^\]]*\]/)[0]));
  assert.ok(!/'from'|data ->> 'from'/.test(fs.readFileSync('sql/2026-11-28-stage2-friends.sql', 'utf8')));
});
