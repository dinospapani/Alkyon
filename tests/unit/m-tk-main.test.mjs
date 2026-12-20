/* m-tk-main (Κύμα 1 εξοπλισμού, Dinos 19/12 23:06 «Ναι» Α–Δ · brief claude/alkyon-m-tk-briefs-2026-12-19.md §2 + §3Β · Βήμα 0 claude/alkyon-m-tk-main-step0-2026-12-19.md).
   Έλεγχοι κώδικα και λογικής· ο έλεγχος στον browser: tests/run.py «m-tk-main». */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const V = SRC('v4/tackle-view.js'), CSS = SRC('v4/log.css'), ST = SRC('v4/store.js');
const fnSrc = (s, name) => { const i = s.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = s.indexOf('{', i); for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; } return s.slice(i, j + 1); };

test('m-tk-main 1: one-row header ‹ Tackle · ⋯ · ＋ — 💡 and 🔔 moved into ⋯', () => {
  assert.match(V, /class:'iconbtn tkplus'/);
  assert.match(V, /class:'iconbtn tkhb tkmore'/);
  assert.doesNotMatch(V, /hbtn\('adv',T\('Τι να βάλω;','What to use\?'\),advisor\),hbtn\('rem'/, 'no 💡/🔔 in the header');
  const mm = fnSrc(V, 'moreMenu');
  for (const k of ["it('adv'", "it('rem'", "it('shop'", "it('set'", "it('view'"]) assert.ok(mm.includes(k), k);
  assert.match(CSS, /\.tkhbs \.tkhb\.tkmore\{display:inline-flex!important\}/, '⋯ never hidden on narrow phones');
});

test('m-tk-main 4: four tabs All · Boxes · Gear · Shopping (Gear only after a first set)', () => {
  assert.match(V, /var TABS=\[\['all',T\('Όλα','All'\)\],\['boxes',T\('Κουτιά','Boxes'\)\]\]\.concat\(hasGear\?\[\['gear',T\('Εργαλεία','Gear'\)\]\]:\[\]\)\.concat\(\[\['shop',T\('Αγορές','Shopping'\)\]\]\);/);
  assert.match(V, /role:'tab','aria-selected':String\(on\)/);
  assert.match(V, /class:'tkcat ty-all'/, 'first chip «All kinds»');
  assert.match(V, /T\('Όλα τα είδη','All kinds'\)/);
  assert.match(CSS, /\.seg\.tktabs button\{min-height:44px;/);
});

test('m-tk-main Α: compact rows are the default for everyone, cards are an option in ⋯ (new key)', () => {
  assert.match(V, /var view=ls\.get\('alkyon-v4-tkview2','list'\)==='grid'\?'grid':'list'/);
  assert.match(V, /ls\.set\('alkyon-v4-tkview2',view\)/);
  assert.match(CSS, /\.tkliw>\.li\.tkc64\{[^}]*min-height:64px/);
  assert.match(CSS, /\.tkc64 \.tkth\{width:52px!important;height:44px!important/);
});

test('m-tk-main 6: −1 on the row only where quantity is tracked, 44 px, «which one?» for several colours, Undo 8″', () => {
  assert.match(V, /var m1=\(!lPick&&countable\(x\)&&x\.qty!=null\)\?h\('button',\{type:'button',class:'tkm1'/);
  assert.match(CSS, /\.tkliw \.tkm1\{flex:none;width:44px;height:44px;/);
  const mo = fnSrc(V, 'minusOne');
  assert.match(mo, /if\(L\.length===1\)\{ lostOne\(L\[0\]\); return; \}/);
  assert.match(mo, /T\('Ποιο;','Which one\?'\)/);
  assert.match(V, /T\('',' left'\),8000,\{label:T\('Αναίρεση','Undo'\)/);
});

test('m-tk-main 5: a lure model in several colours is one row «×N (●1 ●1)»', () => {
  const mk = Function(fnSrc(V, 'modelKey') + '; return modelKey;')();
  assert.equal(mk({ type: 'lure', name: 'Sephia Clinch · Ροζ', brand: 'Shimano' }), mk({ type: 'lure', name: 'Sephia Clinch · Πορτοκαλί', brand: 'Shimano' }));
  assert.notEqual(mk({ type: 'lure', name: 'Sephia Clinch · Ροζ', brand: 'Shimano' }), mk({ type: 'lure', name: 'Sephia Clinch · Ροζ', brand: 'Yamashita' }));
  assert.equal(mk({ type: 'rod', name: 'X · Y' }), '');
  assert.match(V, /if\(!grid&&t\[0\]==='lure'&&!lPick\)\{ var byK=\{\}, units=\[\];/);
});

test('m-tk-main 3: «Needs attention» — gear at sea first, amber (late) when past its usual time (median of done sets, else 12 h)', () => {
  const env = { ls: { v: {}, get(k, d) { return k in this.v ? this.v[k] : d; } } };
  const make = Function('ls', 'T', fnSrc(V, 'gearAll') + fnSrc(V, 'gSince') + fnSrc(V, 'gUsualH') + fnSrc(V, 'gearOut') + '; return {gearOut, gUsualH};');
  const { gearOut, gUsualH } = make(env.ls, a => a);
  const H = 3600000, now = Date.now();
  env.ls.v['alkyon-gear'] = { items: [
    { id: 'a', type: 'net', state: 'out', set: { ta: now - 15 * H, tb: now - 15 * H } },
    { id: 'b', type: 'net', state: 'done', set: { ta: now - 100 * H, tb: now - 100 * H }, haul: { ta: now - 90 * H } },
    { id: 'c', type: 'net', state: 'done', set: { ta: now - 60 * H, tb: now - 60 * H }, haul: { ta: now - 48 * H } },
    { id: 'd', type: 'trap', state: 'out', set: { ta: now - 2 * H } } ] };
  const o = gearOut();
  assert.equal(o.length, 2);
  assert.equal(o[0].it.id, 'a', 'late net first');
  assert.equal(o[0].usual, 11, 'median of 10 h and 12 h');
  assert.equal(o[0].late, true);
  assert.equal(o[1].usual, 12, 'no history → 12 h');
  assert.equal(o[1].late, false);
  env.ls.v['alkyon-gear'] = null; assert.deepEqual(gearOut(), []);
  assert.match(V, /function attnCard\(full\)/);
  assert.match(V, /var tabsOn=!!\(all\.length\|\|hasGear\|\|shop\(\)\.length\); if\(!tabsOn\) tab='all';/, 'no tabs → back to «All»');
  assert.match(V, /var ac=tabsOn&&tab!=='gear'\?attnCard\(tab==='all'\):null;/, 'full only in «All», compact elsewhere, none in «Gear» (would repeat the list)');
  assert.match(V, /if\(full\)\{ var nl=A\.low\.filter\(/, 'shopping/service only in the full card; gear everywhere');
  assert.match(V, /parts\.push\(nl\+' '\+\(nl===1\?T\('έλλειψη'/, 'low items not yet on the list'); assert.match(V, /if\(A\.shop\) parts\.push\(A\.shop\+T\(' στη λίστα'/, 'list count separate (same numbers as the sheet)');
});

test('m-tk-main 3: Serviced / Changed line ask for a date and confirm, with Undo', () => {
  const sd = fnSrc(V, 'svcDone');
  assert.match(sd, /confirmDate\(/);
  assert.match(sd, /undoDiff\(pairs\)\(\)/);
  assert.match(fnSrc(V, 'confirmDate'), /type:'date',value:today\(\),max:today\(\)/);
});

test('m-tk-main 4: Shopping tab = the list with ids; «Out of stock» is computed, not stored (Dinos 23:06 Β)', () => {
  const ls = { v: { 'alkyon-tk-shop': [{ t: 'Αγκίστρια 4/0', d: false }, { t: 'Μολύβια', d: true }] }, get(k, d) { return k in this.v ? JSON.parse(JSON.stringify(this.v[k])) : d; }, set(k, x) { this.v[k] = x; return true; } };
  const make = Function('ls', fnSrc(V, 'shop') + fnSrc(V, 'shopSave') + fnSrc(V, 'shopIds') + fnSrc(V, 'addShop') + '; return {shopIds, addShop};');
  const src = V.slice(V.indexOf("var SHOPK='alkyon-tk-shop';"), V.indexOf('function shopSave'));
  assert.match(src, /function shop\(\)/);
  const { shopIds, addShop } = Function('ls', "var SHOPK='alkyon-tk-shop';" + fnSrc(V, 'shop') + fnSrc(V, 'shopSave') + fnSrc(V, 'shopIds') + fnSrc(V, 'addShop') + '; return {shopIds, addShop};')(ls);
  const a = shopIds();
  assert.ok(a.every(x => typeof x.id === 'string' && x.id), 'every line gets an id');
  assert.deepEqual(a.map(x => [x.t, x.d]), [['Αγκίστρια 4/0', false], ['Μολύβια', true]], 'text and ticks unchanged');
  const ids = a.map(x => x.id); assert.deepEqual(shopIds().map(x => x.id), ids, 'ids are stable');
  assert.equal(addShop('Αγκίστρια 4/0'), null, 'no duplicate open line');
  assert.ok(addShop('Στριφτάρια'));
  assert.match(fnSrc(V, 'outOf'), /countable\(x\)&&x\.qty===0&&!x\.archived/);
  assert.doesNotMatch(ST, /alkyon-tk-shop/, 'not in SETS');
});

test('m-tk-main Γ: one selection rule — petrol --sel + ✓ for active selection, orange only for main actions', () => {
  assert.match(CSS, /:root\{--sel:var\(--sea\);--sel-bg:/);
  assert.match(CSS, /\.seg\.tktabs button\[aria-selected=true\]\{background:var\(--sel-bg\)/);
  assert.match(CSS, /\.tkchiprow \.tkcat\.on\{border-color:var\(--sel\)/);
  assert.match(CSS, /\.tkchiprow \.tkcat\.on small::before\{content:"✓ "/);
  assert.match(CSS, /\.tkpk\.on\{border-color:var\(--sel\)!important/);
  assert.match(CSS, /\.top\.tktop2 \.tkplus\{border:1\.5px solid var\(--accent\)/);
});
