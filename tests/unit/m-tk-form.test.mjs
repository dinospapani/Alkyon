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
  assert.match(V, /lx\?lx\.el:null,colBox,L\.co,lwF,qtyRow,mcB,moreB,mvBox,tcF,tspF,lowF,/ /* polish Β: + mcB, declared · m-tk-lurewt: + lwF (βάρη) πριν από την ποσότητα, declared */, 'colour before quantity, then «More» (Β: + mvBox for the other kinds, declared)');
});

test('colours: 6 basic + «Other» when the model has no colours of its own', () => {
  assert.match(V, /function genCols\(\)\{ var P=\(B\.lure&&B\.lure\.PAL\)\|\|\[\]/);
  assert.match(V, /var SIX=\['pink','orange','red','chart','white','black'\];/, 'six by key: incl. chartreuse, white, black (agent P2)');
  assert.match(V, /if\(c0&&!hit\)\{ coOther=true; ox\.setAttribute\('aria-pressed','true'\); \}/, 'an old custom colour stays in the text field, «Other» pressed'); // m-tk-polish-e (δηλωμένη): με αναφορά, όχι lastChild
  assert.match(CSS, /\.tkcolgen \.tkcol\{flex:0 0 62px;min-width:62px;min-height:60px/);
});

test('limit «Warn when down to» (lowAt): old items empty = 2 as before, new items empty = no warning (−1), only for counted kinds', () => {
  assert.match(V, /function lowAt\(x\)\{ var n=parseInt\(x&&x\.lowAt,10\); return isNaN\(n\)\?2:n; \}/);
  assert.match(V, /else if\(countable\(\{type:v\}\)&&lowIn\.value===''&&!lowOld\) o\.lowAt=-1;/);
  assert.match(V, /if\(countable\(\{type:v\}\)&&lowIn\.value!==''&&lw0>=0\) o\.lowAt=Math\.min\(99,lw0\);/);
  assert.match(V, /'frope','techs','lowAt','len','act',[^\]]*\]\.forEach\(function\(k\)\{ delete KEEP\[k\]; \}\);/, 'an emptied limit is removed (Β: + len, polish: + act, m-tk-gear: + gear fields, declared)');
  assert.ok((V.match(/isLow\b/g) || []).length >= 5, 'reminders, list warning, rows and groups use the same rule');
});

test('Save & next for manual items too; «＋ Other colour» = same model, one record per colour', () => {
  assert.match(V, /function nxVis\(\)\{ nxtB\.hidden=!!e\|\|ty\.value==='set'; samB\.hidden=true;[^\n]*if\(nxtB\.parentNode\) nxtB\.parentNode\.hidden=nxtB\.hidden&&samB\.hidden; \}/ /* polish Β: samB → φύλλο «Πολλά χρώματα», declared */);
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

/* ===== m-tk-form Β (καλάμι και υπόλοιπα είδη: 2–4 πεδία, τα άλλα στο «Περισσότερα ▾») ===== */
function fnSrc(name) { const i = V.indexOf('function ' + name + '('); assert.ok(i >= 0, name); const j = V.indexOf('\n', i); return V.slice(i, j); }

test('Β: rod length `len` stored in metres; empty = nothing saved; read from specs only as a placeholder', () => {
  const env = { u: 'm' };
  const f = new Function('env', 'var rnd=function(x,n){ var p=Math.pow(10,n); return Math.round(x*p)/p; }; var uget=function(){ return {r:env.u}; };\n'
    + fnSrc('Ru').replace(/ function Lr[\s\S]*$/, '') + '\n' + 'function Lr(m){ m=+m; return Ru()===\'ft\'?rnd(m/0.3048,1):rnd(m,2); } function lrIn(v){ return rnd(Ru()===\'ft\'?v*0.3048:v,3); }\n'
    + fnSrc('lenOf') + '\nreturn {Lr:Lr,lrIn:lrIn,lenOf:lenOf};');
  const H = f(env);
  assert.equal(H.lenOf('2,70 m · 10–40 g · fast'), 2.7);
  assert.equal(H.lenOf('PE 0.8 · 2.4m'), 2.4);
  assert.equal(H.lenOf('σειρά · 1,83–2,19 m (3 μοντέλα)'), null, 'a series is not one length');
  assert.equal(H.lenOf('120 mm'), null, 'mm is not metres');
  assert.equal(H.lenOf(''), null);
  assert.equal(H.Lr(2.7), 2.7); assert.equal(H.lrIn(2.7), 2.7);
  env.u = 'ft'; assert.equal(H.Lr(2.1336), 7); assert.equal(H.lrIn(7), 2.134);
  assert.match(V, /if\(v==='rod'\)\{ var ln0=num\(lenI\.value\); if\(ln0>0\)\{ if\(lenI\.value===i0\.len&&e&&e\.type==='rod'&&e\.len\) o\.len=e\.len;/, 'unchanged value keeps the stored metres (no rounding drift); m-tk-gear: only a rod len, declared');
  assert.match(V, /var lm=lrIn\(ln0\); if\(lm<0\.8\|\|lm>8\)\{ err\.textContent=/, 'agent P2: 270 typed as ft or cm is refused, not stored as 82 m');
  assert.equal(H.lenOf('Length:2.4m'), 2.4);
  assert.match(V, /'techs','lowAt','len','act',[^\]]*\]\.forEach\(function\(k\)\{ delete KEEP\[k\]; \}\);/, 'an emptied length is removed (polish: + act, m-tk-gear: + gear fields, declared)');
  assert.match(V, /var lenI=inp\(e&&e\.type==='rod'&&e\.len>0\?B\.tkDec\(String\(Lr\(e\.len\)\)\):'',''\);/, 'old rods without len open with an empty field');
  assert.match(V, /if\(v==='rod'\)\{ lenPh\(\);/ /* polish: + min–max sync, declared */, 'placeholder follows the specs when the kind becomes rod (agent P2)');
});

test('Β: rod form = Model, Length, Casting weight, PE, Technique; specs, water, notes, photo under «More»', () => {
  assert.match(V, /L\.pst,L\.len,L\.rw,L\.rp,L\.act,L\.rt,/ /* m-tk-gear: + πεδία εργαλείων, declared */, 'length before casting weight (polish: + Power, declared)');
  assert.match(V, /rw:fld\(T\('Βάρος ρίψης \(','Casting weight \('\)\+Wu\(\)\+'\)',rwM\.el\)/ /* polish: min–max, declared */);
  assert.match(V, /L\.rw\.hidden=L\.rp\.hidden=L\.rt\.hidden=L\.len\.hidden=L\.act\.hidden=v!=='rod';/ /* polish: + Power, declared */);
  assert.match(V, /var MORE=\{net:\[L\.sp,L\.nt,phRow\],ll:\[L\.sp,L\.nt,phRow\],trap:\[L\.sp,L\.nt,phRow\],rod:\[L\.sp,L\.wa,L\.nt,phRow\],/ /* m-tk-gear: + εργαλεία, declared */);
  assert.match(V, /L\.qt\.hidden=s\|\|v==='rod'\|\|v==='reel';/, 'still no quantity for rods (m-tk-fix 6)');
});

test('Β: other kinds show 2–4 fields; the rest move into «More» and come back when the kind changes', () => {
  assert.match(V, /reel:\[L\.ha,L\.dr,L\.cp,L\.sv,L\.mi,L\.wa,L\.nt,phRow\],line:\[L\.sn,L\.mi,L\.wa,L\.nt,phRow\],leader:\[L\.sn,L\.mi,L\.wa,L\.nt,phRow\],hook:\[L\.sp,L\.hc,lowF,L\.wa,L\.nt,phRow\],acc:\[L\.sp,lowF,L\.wa,L\.nt,phRow\]\};/);
  /* m-tk-acccol (δηλωμένη αλλαγή, Μ7.38): τα πεδία γυρίζουν «σπίτι» και ξαναμπαίνουν μόνο όταν αλλάζει το είδος· με ίδιο είδος καμία μετακίνηση (αλλιώς το πεδίο που γράφεις χάνει την εστίαση) */
  assert.match(V, /function lvis\(\)\{ var on=isLure\(\), lc=lcOn\(\), r=on\?findLibRow\(\):null, mk0=on\?null:MORE\[ty\.value\], lk=\(on\?'L\|':'N\|'\)\+ty\.value, keep=mvSame\(lk,mk0\)[^\n]*if\(!keep\) mvBack\(\); if\(ty\.value==='rod'\)\{ rwM\.sync\(\); rpM\.sync\(\); \}[^\n]*var mk=on\?null:MORE\[ty\.value\];/ /* polish: sync min–max, declared */, 'everything goes home first when the kind changes, before the lure fields move');
  assert.match(V, /if\(mk&&!keep\) mvIn\(mk\); mvKey=lk; mvBox\.classList\.toggle\('tkfold',!!mk&&!moreOpen\);/);
  assert.match(V, /moreB\.hidden=!\(on\|\|mk\);/, 'sets and spearfishing keep today’s form');
  assert.match(V, /L\.mi,L\.hs,L\.kd,L\.ak,L\.qt,/, 'hook size and accessory kind before quantity');
  assert.ok(!/MORE=\{[^}]*\bset:/.test(V), 'set: as today');
});

test('Β (ChatGPT P2): short accessory tile names (full name in title/aria) and no hint under Library/Label', () => {
  assert.match(V, /var AKSH=\{swivel:T\('Στριφτάρι','Swivel'\),'snap':T\('Κλιπ','Snap'\),ring:T\('Κρικάκι','Ring'\),beads:T\('Χάντρες','Beads'\),led:T\('Φωτάκι LED','LED light'\),rig:T\('Έτοιμο rig','Ready rig'\)\};/);
  assert.match(V, /var akPick=pickGrid\(ak,ACCK\.map\(function\(k\)\{ return \[k\[0\],AKSH\[k\[0\]\]\|\|k\[1\],k\[1\]\]; \}\),/);
  assert.match(V, /var brwRow=h\('div',\{class:'tkbrw'\},h\('div',\{class:'tkbrw2'\},brw,lbl\)\);/);
  assert.ok(!/Βρες το έτοιμο μοντέλο/.test(V));
});
