// m-tk-listb (Dinos 29/12 21:32 «Ναι, υλοποιήστε τη Β+»): λίστα Εξοπλισμού — φίλτρα που φαίνονται, αριθμοί με μονάδα.
// Οι πραγματικές οθόνες και τα πατήματα ελέγχονται στο tests/run.py «m-tk-listb»· εδώ τρέχουν οι ίδιες οι συναρτήσεις μέτρησης.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const V = fs.readFileSync(new URL('../../v4/tackle-view.js', import.meta.url), 'utf8');
const CSS = fs.readFileSync(new URL('../../v4/log.css', import.meta.url), 'utf8');
function fn(name) { const i = V.indexOf('function ' + name + '('); assert.ok(i > 0, name); let d = 0, j = V.indexOf('{', i); for (let k = j; ; k++) { if (V[k] === '{') d++; else if (V[k] === '}' && !--d) return V.slice(i, k + 1); } }
function make({ en = false, yd = false, plF = null, per = {}, warn = {} } = {}) {
  return new Function('T', 'Lm', 'Lu', 'plF', 'plPer', 'skWarn', `${['pcsN', 'entN', 'countable', 'isM', 'qHere', 'stockTx', 'shL'].map(fn).join('\n')}; return {pcsN,entN,qHere,stockTx,shL};`)(
    (a, b) => (en ? b : a), (m) => (yd ? Math.round(m * 1.09361) : Math.round(m)), () => (yd ? 'yd' : 'm'), plF, (x) => per[x.id] || null, warn);
}
const L = [{ type: 'line', qty: 300 }, { type: 'leader', qty: 50 }, { id: 'a', type: 'lure', qty: 5 }, { type: 'hook', qty: 36 }, { type: 'rod' }, { type: 'reel' }, { type: 'set' }];

test('pieces and metres are never added together', () => {
  assert.equal(make().stockTx(L), '41 τεμάχια · 350 m');
  assert.equal(make({ en: true }).stockTx(L), '41 pieces · 350 m');
  assert.equal(make({ yd: true }).stockTx([L[0]]), '328 yd', 'the user\'s unit');
  assert.equal(make().stockTx([L[0]]), '300 m', 'line alone: no «0 pieces»');
  assert.equal(make().stockTx([L[4], L[5], L[6]]), '', 'rods, reels, sets: entries only');
});
test('zero is zero, unknown is unknown', () => {
  assert.equal(make().stockTx([{ type: 'lure', qty: 0 }]), '0 τεμάχια');
  assert.equal(make().stockTx([{ type: 'lure' }]), '1 χωρίς ποσότητα');
  assert.equal(make({ en: true }).stockTx([{ type: 'lure', qty: 1 }, { type: 'acc' }, { type: 'line' }]), '1 piece · 2 without quantity');
  assert.equal(make({ warn: { a: 1 } }).stockTx([L[2]]), '5 τεμάχια ?', 'a quantity marked «check» stays marked in the total');
});
test('with a place filter only the pieces that are there are counted', () => {
  const f = make({ plF: 'pl-boat', per: { a: { 'pl-boat': 2, 'pl-home': 3 } } });
  assert.equal(f.stockTx([L[2]], {}), '2 τεμάχια');
  assert.equal(f.qHere(L[2], {}, true), 5, 'inside an opened box: all of it');
});
test('singular / plural, short chip label', () => {
  assert.equal(make().entN(1), '1 καταχώριση'); assert.equal(make().entN(0), '0 καταχωρίσεις'); assert.equal(make({ en: true }).entN(1), '1 entry');
  assert.equal(make().shL('Πετονιές (leader)'), 'Πετονιές');
});
test('technique and archive act only with Lures (nothing hidden without a visible filter); same check for list and numbers', () => {
  assert.match(fn('fNow'), /k:lu\?lTech:'',a:lu&&lArch/);
  assert.match(V, /:hit\(x,F0,LM\); \}\);/); assert.match(fn('paintBar'), /hit\(x,g,M\)/);
  assert.match(fn('setCat'), /lTech=''; lArch=false;/);
});
test('filters wrap, 44 px, no horizontal scroll', () => {
  const r = CSS.match(/\.tkfw\{[^}]*\}/)[0]; assert.match(r, /flex-wrap:wrap/); assert.doesNotMatch(r, /overflow/);
  assert.match(CSS, /\.tkfw \.tkf\{[^}]*min-height:44px/); assert.match(CSS, /\.tksortb\{[^}]*min-height:44px/);
});
