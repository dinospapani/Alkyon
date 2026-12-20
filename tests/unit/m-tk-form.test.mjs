/* m-tk-form Α (Dinos 20/12 14:21 «Ναι», brief alkyon-m-tk-form-brief-2026-12-20.md): φόρμα τεχνητού πιο σύντομη. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const V = fs.readFileSync(path.join(ROOT, 'v4/tackle-view.js'), 'utf8');
const CSS = fs.readFileSync(path.join(ROOT, 'v4/log.css'), 'utf8');

test('«Περισσότερα ▾»: closed for a new lure, open when editing; holds techniques, species, limit, notes, photo', () => {
  assert.match(V, /var moreOpen=!!e, moreB=h\('button',\{type:'button',class:'btn full tkmoreb','aria-expanded':String\(!!e\)/);
  assert.match(V, /var fold=on&&!moreOpen; \[tcF,tspF,L\.nt,phRow,lowF\]\.forEach\(function\(x\)\{ x\.classList\.toggle\('tkfold',fold\); \}\);/);
  assert.match(CSS, /\.bform \.tkfold\{display:none!important\}/);
  assert.match(V, /lx\?lx\.el:null,colBox,L\.co,qtyRow,moreB,tcF,tspF,lowF,/, 'colour before quantity, then «More»');
});

test('colours: 6 basic + «Other» when the model has no colours of its own', () => {
  assert.match(V, /function genCols\(\)\{ var P=\(B\.lure&&B\.lure\.PAL\)\|\|\[\]/);
  assert.match(V, /var SIX=\['pink','orange','red','chart','white','black'\];/, 'six by key: incl. chartreuse, white, black (agent P2)');
  assert.match(V, /if\(c0&&!hit\)\{ coOther=true; row\.lastChild\.setAttribute\('aria-pressed','true'\); \}/, 'an old custom colour stays in the text field, «Other» pressed');
  assert.match(CSS, /\.tkcolgen \.tkcol\{flex:0 0 62px;min-width:62px;min-height:60px/);
});

test('limit «Warn when down to» (lowAt): old items empty = 2 as before, new items empty = no warning (−1), only for counted kinds', () => {
  assert.match(V, /function lowAt\(x\)\{ var n=parseInt\(x&&x\.lowAt,10\); return isNaN\(n\)\?2:n; \}/);
  assert.match(V, /else if\(countable\(\{type:v\}\)&&lowIn\.value===''&&!lowOld\) o\.lowAt=-1;/);
  assert.match(V, /if\(countable\(\{type:v\}\)&&lowIn\.value!==''&&lw0>=0\) o\.lowAt=Math\.min\(99,lw0\);/);
  assert.match(V, /'frope','techs','lowAt'\]\.forEach\(function\(k\)\{ delete KEEP\[k\]; \}\);/, 'an emptied limit is removed');
  assert.ok((V.match(/isLow\b/g) || []).length >= 5, 'reminders, list warning, rows and groups use the same rule');
});

test('Save & next for manual items too; «＋ Other colour» = same model, one record per colour', () => {
  assert.match(V, /function nxVis\(\)\{ nxtB\.hidden=!!e\|\|ty\.value==='set'; samB\.hidden=!!e\|\|!isLure\(\)\|\|!nm\.value\.trim\(\); if\(nxtB\.parentNode\) nxtB\.parentNode\.hidden=nxtB\.hidden&&samB\.hidden; \}/);
  assert.match(V, /var K=opt\.keep, man=!K\.lib\|\|!!K\.same;/, 'library flow: next model brings its own kind/box/techniques (agent P1)');
  assert.match(V, /if\(K\.kind&&kd\.value!==K\.kind\)/);
  assert.match(V, /if\(K\.same\)\{ nm\.value=K\.same; nm\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\);/);
  assert.match(CSS, /\.tksavebar \.tksec > \.btn\{flex:1 1 0;min-width:0;min-height:48px/);
});

test('an old item saved unchanged keeps its brand and gets no empty spec; texts from ChatGPT', () => {
  assert.match(V, /brand:isSet\?'':\(br\.value\.trim\(\)\|\|\(e&&L\.br\.hidden&&e\.type===v\?String\(e\.brand\|\|''\):''\)\)/);
  assert.match(V, /if\(e&&e\.spec==null&&o\.spec===''\) delete o\.spec;/);
  assert.match(V, /T\('Δεν μετράω ποσότητα','I don’t track quantity'\)/);
  assert.match(V, /T\('Αυτόματη επιλογή στην έναρξη εξόδου','Pick automatically at trip start'\)/);
  assert.match(V, /pre=d&&d\.se!=null\?'#'\+\(\+d\.se\)\.toFixed\(1\):''/, 'squid-jig size from the Library');
});
