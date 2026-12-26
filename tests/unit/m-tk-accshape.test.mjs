/* m-tk-accshape (brief §3 και §7, Dinos 26/12/2026 01:35): σχήμα φελλού / βαριδιού. Ο έλεγχος στον browser: tests/run.py «m-tk-accshape». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8'), A = fs.readFileSync(path.join(ROOT, 'v4/tackle-art.js'), 'utf8');
const line = re => { const m = V.match(re); assert.ok(m, String(re)); return m[0]; };
const SRC = [line(/var WACC=.*/), line(/function hasW\(.*/), line(/var LW_SUFA=.*/), line(/function lwStripA\(.*/), line(/function lwNameA\(.*/), V.slice(V.indexOf('var AC_KIND='), V.indexOf('function acHex('))].join('\n');
const mk = EN => new Function('EN', SRC + '\nreturn {SHP:AC_SHP,shp:acShp,lab:acShL,fw:acFW,isAuto:acIsAuto,plan:acPlan,build:acBuild,clash:shClash,of:acShOf,hay:acShHay};')(EN);
const el = mk(false), en = mk(true);

test('σχήματα: κλειδιά, σειρά, κάθε εικόνα υπάρχει', () => {
  assert.deepEqual(el.SHP.float.map(x => x[0]), ['oval', 'round', 'cigar', 'pear', 'stick', 'bubble', 'bombarda', 'waggler', 'other']);
  assert.deepEqual(el.SHP.sinker.map(x => x[0]), ['egg', 'split', 'bell', 'pear', 'pyramid', 'ball', 'bomb', 'grip', 'hex', 'diamond', 'torpedo', 'flat', 'other']);
  for (const n of ['a-float-bubble-c', 'a-float-bubble-c-m']) assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3', n + '.webp')), n);
  for (const k of ['float', 'sinker']) for (const s of el.SHP[k]) if (s[0] !== 'other') { const n = 'a-' + k + '-' + s[0]; assert.ok(A.includes('"' + n + '":1'), n); assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3', n + '.webp')), n); if (n !== 'a-float-bubble') assert.ok(fs.existsSync(path.join(ROOT, 'img/tk3', n + '-m.webp')), n + '-m'); }
});
test('acShp: μόνο για το είδος του, άγνωστο = κανένα, «Άλλο» με περιγραφή', () => {
  assert.equal(el.shp({ kind: 'float', shp: 'pear' }), 'pear'); assert.equal(el.shp({ kind: 'float', shp: 'egg' }), ''); assert.equal(el.shp({ kind: 'beads', shp: 'pear' }), ''); assert.equal(el.shp({ kind: 'float', shp: 'futureX' }), ''); assert.equal(el.shp({ kind: 'sinker', shp: '=κου/τάλι' }), '=κου τάλι'); assert.equal(el.shp({ kind: 'sinker', shp: '= ' }), 'other'); assert.equal(el.shp(null), '');
  assert.equal(el.lab({ kind: 'float', shp: 'pear' }), 'Ανάποδη σταγόνα'); assert.equal(el.lab({ kind: 'sinker', shp: 'pear' }), 'Αχλάδι');
});
test('όνομα: σχήμα στη θέση της λέξης, αντικαθιστά, ΕΛ ↔ EN, «Άλλο» σκέτο = το είδος', () => {
  assert.equal(el.build({ kind: 'float', shp: 'cigar', cl: 'blue', cl2: 'white' }, '2 g'), 'Φελλός μακρόστενος · μπλε/άσπρο · 2 g');
  assert.equal(en.build({ kind: 'sinker', shp: 'grip' }, '100 g'), 'Grip sinker · 100 g'); assert.equal(el.build({ kind: 'sinker', shp: 'split' }, '1 g'), 'Σχιστά μολυβάκια · 1 g'); assert.equal(el.build({ kind: 'sinker', shp: 'other' }, ''), 'Βαρίδι');
  const o = { kind: 'float', shp: 'cigar', name: 'Φελλός μακρόστενος · μπλε · 2 g', cl: 'blue', w: [2] };
  assert.ok(el.isAuto(o)); assert.ok(el.isAuto({ ...o, name: 'Cigar float · blue · 2 g' })); assert.ok(el.plan(o.name, { ...o, shp: 'round' }, o).auto);
  assert.ok(el.isAuto({ ...o, name: 'Φελλός · μπλε · 2 g' }), 'σκέτο είδος με σχήμα στα πεδία');
  assert.equal(el.isAuto({ kind: 'sinker', name: 'Βαρίδι ελιά · 40 g', w: [40] }), false, 'το «ελιά» χωρίς shp το έγραψε ο χρήστης: δεν χάνεται');
});
test('δύο κινητά: το σχήμα ανήκει στο είδος για το οποίο διαλέχτηκε', () => {
  const e = { kind: 'float' };
  assert.equal(el.clash(e, { kind: 'float', shp: 'pear' }, { kind: 'sinker' }, { kind: 'sinker', shp: 'pear' }), true);
  assert.equal(el.clash(e, { kind: 'sinker' }, { kind: 'float', shp: 'pear' }, { kind: 'sinker', shp: 'pear' }), true);
  assert.equal(el.clash(e, { kind: 'float', shp: 'pear' }, { kind: 'float' }, { kind: 'float', shp: 'pear' }), false);
  assert.equal(el.clash({ kind: 'float', shp: 'pear' }, { kind: 'sinker', shp: 'pear' }, { kind: 'float', shp: 'pear' }, { kind: 'sinker', shp: 'pear' }), false, 'ένα κινητό: φελλός σταγόνα → βαρίδι αχλάδι, ίδιο κλειδί');
  assert.equal(el.of({ kind: 'sinker', name: 'Βαρίδι ελιά · 40 g' }), 'egg'); assert.equal(el.of({ kind: 'sinker', name: 'Rapala ελιά' }), '');
  assert.equal(el.clash(e, { kind: 'float' }, { kind: 'sinker', shp: 'pear' }, { kind: 'sinker', shp: 'pear' }), false);
});
test('αναζήτηση: λέξεις καταστημάτων, όχι στο όνομα', () => { assert.ok(el.hay({ kind: 'sinker', shp: 'split' }).join(' ').includes('σκάγια')); assert.ok(el.hay({ kind: 'sinker' }).includes('μολύβι')); assert.ok(el.hay({ kind: 'float', shp: 'cigar' }).join(' ').includes('πούρο')); });
