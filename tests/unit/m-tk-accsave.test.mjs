/* m-tk-accsave (brief claude/alkyon-m-tk-accsave-brief-2026-12-26.md v4, Dinos 26/12/2026 01:35): φελλός, βαρίδι, χάντρες, φωτάκι αποθηκεύονται χωρίς μοντέλο·
   το αυτόματο όνομα ξαναχτίζεται ολόκληρο, του χρήστη δεν αλλάζει. Ο έλεγχος στον browser: tests/run.py «m-tk-accsave». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8'), CSS = fs.readFileSync(path.join(ROOT, 'v4/log.css'), 'utf8');
const line = re => { const m = V.match(re); assert.ok(m, String(re)); return m[0]; };
const SRC = [line(/var WACC=.*/), line(/function hasW\(.*/), line(/var LW_SUFA=.*/), line(/function lwStripA\(.*/), line(/function lwNameA\(.*/),
  V.slice(V.indexOf('var AC_KIND='), V.indexOf('function acHex('))].join('\n');
const mk = EN => new Function('EN', SRC + '\nreturn {word:acWord,isAuto:acIsAuto,plan:acPlan,build:acBuild,suf:acSuf,model:acModel,name:acName,base:acBase,re:acRe};')(EN);
const el = mk(false), en = mk(true), g = x => x + ' g';
/* ίδια σειρά με τη φόρμα: σχέδιο → όνομα */
const save = (A, n, nw, w, old) => { const p = A.plan(n, nw, old || null); return p.auto ? A.build(nw, A.suf(w, n, old || null, g, nw.kind)) : p; };

test('new, empty name: from kind, colours, weight; the other kinds still need a model', () => {
  assert.equal(save(el, '', { kind: 'float', cl: 'blue', cl2: 'white' }, [2]), 'Φελλός · μπλε/άσπρο · 2 g');
  assert.equal(save(el, '', { kind: 'sinker' }, [40]), 'Βαρίδι · 40 g');
  assert.equal(save(el, '  ', { kind: 'beads', cl: 'red', glow: true }, null), 'Χάντρες · κόκκινο · φωσφοριζέ');
  assert.equal(save(en, '', { kind: 'led', cl: 'green' }, null), 'LED light · green');
  assert.equal(save(el, '', { kind: 'float' }, null), 'Φελλός');
  for (const kind of ['swivel', 'snap', 'ring', 'rig', 'other', '', 'c:x', 'toString']) assert.deepEqual(el.plan('', { kind }, null), { auto: false, own: false, need: true, model: false }, kind);
});
test('edit: clearing the name keeps colour and weight (P0), with and without colour', () => {
  const o = { kind: 'float', name: 'Ball · κίτρινο/μαύρο · 3 g', cl: 'yellow', cl2: 'black', w: [3] };
  assert.equal(save(el, '', o, [3], o), 'Φελλός · κίτρινο/μαύρο · 3 g');
  assert.equal(save(el, '', { kind: 'sinker', w: [80] }, [80], { kind: 'sinker', name: 'Πυραμίδα 80 g', w: [80] }), 'Βαρίδι · 80 g');
  assert.equal(save(el, '', { kind: 'float', cl: 'red' }, [5], { ...o, cln: 1, name: 'Δικό μου' }), 'Φελλός · κόκκινο · 5 g', 'σβήσιμο δικού μου ονόματος = αυτόματο');
});
test('auto name is rebuilt: colour, kind, language; checked with the OLD kind and colours', () => {
  const o = { kind: 'float', name: 'Φελλός · μπλε · 2 g', cl: 'blue', w: [2] };
  assert.equal(el.isAuto(o), true);
  assert.equal(save(el, o.name, { kind: 'float', cl: 'red' }, [3], o), 'Φελλός · κόκκινο · 3 g');
  assert.equal(save(el, o.name, { kind: 'sinker', cl: 'blue' }, [2], o), 'Βαρίδι · μπλε · 2 g');
  assert.equal(save(en, o.name, { kind: 'float', cl: 'blue' }, [2], o), 'Float · blue · 2 g');
  assert.equal(save(el, 'Float · blue · 2 g', { kind: 'float', cl: 'blue' }, [2], { ...o, name: 'Float · blue · 2 g' }), 'Φελλός · μπλε · 2 g');
  assert.equal(save(el, o.name, { kind: 'beads', cl: 'blue' }, null, o), 'Χάντρες · μπλε', 'το βάρος που βγήκε δεν μένει στο όνομα');
  assert.deepEqual(el.plan(o.name, { kind: 'swivel' }, o), { auto: false, own: false, need: true, model: false }, 'φελλός → στριφτάρι: ποτέ στριφτάρι με όνομα «Φελλός»');
});
test('a name the user wrote never changes; the word of the other language is his own (cln)', () => {
  const u = { kind: 'float', name: 'Ball · μπλε · 2 g', cl: 'blue', w: [2] };
  assert.deepEqual(el.plan(u.name, { kind: 'float', cl: 'red' }, u), { auto: false, own: false, need: false, model: false });
  assert.deepEqual(el.plan('Float', { kind: 'float' }, null), { auto: false, own: true, need: false, model: false });
  assert.equal(el.plan('Φελλός', { kind: 'float' }, null).auto, true, 'η λέξη της γλώσσας μου = κενό');
  assert.equal(el.isAuto({ kind: 'float', name: 'Float', cln: 1 }), false);
  assert.deepEqual(el.plan('Float · μπλε', { kind: 'float', cl: 'red' }, { kind: 'float', name: 'Float · μπλε', cl: 'blue', cln: 1 }), { auto: false, own: false, need: false, model: false }, 'cln: ανέγγιχτο');
  assert.deepEqual(el.plan('Φελλός Κ', { kind: 'float' }, null), { auto: false, own: false, need: false, model: false });
  assert.equal(el.isAuto({ kind: 'float', name: 'Φελλός · κίτρινο · 3 g', w: [3] }), false, 'χρώμα μόνο στο κείμενο: δεν ξαναχτίζεται, θα χανόταν');
});
test('weight in the text stays when the record has not exactly one weight', () => {
  const t = { kind: 'sinker', name: 'Βαρίδι 5 g' };
  assert.equal(save(el, t.name, { kind: 'sinker', cl: 'red' }, null, t), 'Βαρίδι · κόκκινο · 5 g');
  assert.equal(save(el, '', { kind: 'sinker' }, null, t), 'Βαρίδι · 5 g');
  assert.equal(save(el, 'Βαρίδι', { kind: 'sinker' }, [20, 40], { kind: 'sinker', name: 'Βαρίδι', w: [20, 40] }), 'Βαρίδι');
});
test('review round 1: own word follows the colour, model over auto, text and field that disagree, kinds without weight', () => {
  const f = { kind: 'float', name: 'Float · μπλε · 2 g', cl: 'blue', w: [2], cln: 1 };
  assert.equal(el.name(f.name, { kind: 'float', cl: 'red' }, f, true), 'Float · κόκκινο · 2 g');
  assert.equal(el.name('Δικό μου', { kind: 'float', cl: 'red' }, { ...f, name: 'Δικό μου' }, true), 'Δικό μου');
  assert.equal(el.re({ ...f, cl: 'red' }, [f]).name, 'Float · κόκκινο · 2 g');
  const a = { kind: 'float', name: 'Φελλός · μπλε · 2 g', cl: 'blue', w: [2] };
  assert.equal(el.plan('Rapala', a, a).model, true); assert.equal(el.model('Rapala', { kind: 'float', cl: 'red' }, a, '3 g'), 'Rapala · κόκκινο · 3 g');
  assert.equal(el.model('Rapala · μπλε · 2 g', { kind: 'float', cl: 'red' }, a, '2 g'), 'Rapala · κόκκινο · 2 g', 'όχι δύο χρώματα');
  assert.equal(el.isAuto({ kind: 'sinker', name: 'Βαρίδι 100 g', w: [80] }), false); assert.equal(el.isAuto({ kind: 'sinker', name: 'Βαρίδι · 2 oz', w: [56.7] }), true); assert.equal(el.isAuto({ kind: 'float', name: 'Φελλός · 3,5 g', w: [3.5] }), true);
  for (const [z, w] of [['0.18', 5], ['0,04', 1], ['0.11', 3]]) assert.equal(el.isAuto({ kind: 'sinker', name: 'Βαρίδι · ' + z + ' oz', w: [w] }), true, 'στρογγύλευση oz ' + w);
  assert.equal(el.model('Rapala · 2 g', { kind: 'beads', cl: 'blue' }, a, ''), 'Rapala · μπλε', 'το βάρος που βγήκε'); assert.equal(el.model('Rapala 7 g', { kind: 'float' }, { ...a, w: null, name: 'Φελλός' }, ''), 'Rapala 7 g');
  const t = { kind: 'sinker', name: 'Βαρίδι 5 g' }; assert.equal(save(el, t.name, { kind: 'beads' }, null, t), 'Χάντρες'); assert.equal(save(el, 'Χάντρες 5 g', { kind: 'beads' }, null), 'Χάντρες · 5 g');
});
test('wiring: one name for preview and save, message in place, «already have» without weight', () => {
  assert.match(V, /return acP2\(acW\(\)\)\|\|n; \}/); assert.match(V, /if\(acPl\.auto\|\|acPl\.model\)\{ o\.name=acP2\(o\.w\); delete o\.cln; \} if\(acPl\.own\) o\.cln=1; \}/);
  assert.match(V, /inp\.setAttribute\('aria-invalid','true'\); inp\.setAttribute\('aria-describedby',[^;]*\); try\{ inp\.focus\(/, 'aria πριν από την εστίαση');
  assert.match(V, /if\(awF\.hidden\) acF\.after\(awAsk\);/); assert.match(V, /name:'@auto'/);
  assert.match(CSS, /\.sheet\.tkform\{--tkerr:/);
});
