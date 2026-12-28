// m-fcd-days (C1 του m-fc-design, Dinos 16/12 18:29 «ό,τι προτείνεις κάνε»): Ημέρες = σχέδιο Β + κουμπιά Α, μετά από κριτική σχεδιαστή/καπετάνιου/ChatGPT
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const fn = (src, name) => { const i = src.indexOf('function ' + name + '('); assert.ok(i >= 0, name); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1); };
const F = R('v4/forecast-view.js');

test('άνεμος ως προς την ακτή από το fetch: προς την ακτή (≥10 km & ≥4 Bft, ή ≥5 km & ≥5 Bft), από τη στεριά (<2 km & ≥4 Bft), χωρίς δεδομένα ≠ «όχι»', () => {
  let W = null; const ctx = { wvQ: () => W, isFinite };
  const coastF = vm.runInNewContext('(' + fn(F, 'coastF') + ')', ctx);
  W = { src: 'coast', fetchKm: 40 }; assert.equal(coastF({ wind: 12 }).on, true); assert.equal(coastF({ wind: 9 }).on, false);
  W = { src: 'coast', fetchKm: 7 }; assert.equal(coastF({ wind: 12 }).on, false); assert.equal(coastF({ wind: 18 }).on, true);
  W = { src: 'coast', fetchKm: 1 }; assert.equal(coastF({ wind: 12 }).off, true); assert.equal(coastF({ wind: 8 }).off, false);
  W = { src: 'model' }; const nd = coastF({ wind: 20 }); assert.equal(nd.nd, true); assert.equal(nd.on, false);
  W = null; assert.equal(coastF({ wind: 20 }).nd, true);
});

test('μία προειδοποίηση με προτεραιότητα: επιστροφή (2 ώρες μετά) > προς την ακτή αργότερα > από τη στεριά > μεγάλα κύματα (ακτή) > ριπές· νύχτα μόνο αν δεν υπάρχει άλλη', () => {
  // ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fcd-species (1.14.304): η επιστροφή από τον κοινό κανόνα packBy (ως 3 ώρες μετά, «Ξεκίνα επιστροφή ως» = T − 1 ώρα / νύχτα 1,5)
  assert.match(F, /var PB=!bad&&!stay&&wIdx>=0\?packBy\(D,W,fc\):null, retQ=PB\?PB\.q:null, retRed=!!\(PB&&PB\.red\);/);
  /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fc-wx1: οι ριπές έγιναν «μπουρίνι» (sqTx) μέσα στη λίστα wxIt με τη σειρά του καπετάνιου (καταιγίδα > εκτός ορίων > μπουρίνι > ομίχλη > ακτή > βροχή > κρύο) — m-fc-wx.test.mjs */
  const order = ['Η θάλασσα χαλάει νωρίς: από ', "relT(onL)+': '", 'Άνεμος από τη στεριά', 'Μεγάλα κύματα στα βράχια', 'Ριπές έως '].map(t => F.indexOf(t));
  assert.ok(order.every(i => i > 0)); assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(F, /if\(warn1\) xtra=xtra\.filter\(function\(t\)\{ return !\/\^\(νύχτα\|night\)\/\.test\(t\); \}\);/);
  assert.match(F, /if\(pre\.length&&!warn1o\)/); /* m-fc-wx1: warn1o = η προειδοποίηση θάλασσας πριν από τον καιρό */ // και η κεχριμπαρί «πριν το παράθυρο» μόνο όταν δεν υπάρχει ήδη προειδοποίηση
  assert.match(F, /class:'fcasea '\+\(bad\|\|stay\|\|retRed\?'bad':seaWarn\|\|nearW\?'warn':missW\?'na':'ok'\)/);
  assert.match(F, /bigW=shore&&whs\.filter\(function\(q\)\{ var v=wvV\(q,fc\); return v!=null&&v>=0\.5&&q\.period!=null&&q\.period>=7; \}\)\[0\]/);
  assert.match(F, /gustW=whs\.filter\(function\(q\)\{ return q\.gust!=null&&q\.wind!=null&&q\.gust-q\.wind>=10; \}\)\[0\]/);
});

test('σχετικός χρόνος < 24 ώρες («σε 5 ώρες»)', () => {
  const m = F.match(/var relT=function\(q\)\{[^\n]*?\};/); assert.ok(m);
  const ctx = { D: { date: 'd0' }, isT: true, nh: 10, td: 'd0', T: a => a, B: { dayName: () => 'Πέμ' }, hh: x => String(x).padStart(2, '0') + ':00' };
  const relT = vm.runInNewContext('(function(){ ' + m[0] + ' return relT; })()', ctx);
  assert.equal(relT({ _dd: ctx.D, hr: 15 }), 'σε 5 ώρες'); assert.equal(relT({ _dd: ctx.D, hr: 11 }), 'σε 1 ώρα'); assert.equal(relT({ _dd: { date: 'd1' }, hr: 9 }), 'σε 23 ώρες');
  assert.equal(relT({ _dd: { date: 'd1' }, hr: 11 }), 'Πέμ 11:00');
});

test('σήμερα η λωρίδα = 24 ώρες από τώρα (σήμερα + αύριο), «Τώρα» αντί για πορτοκαλί γραμμή· σειρά ανέμου κάθε 2 ώρες με κίτρινο «προς την ακτή»', () => {
  assert.match(F, / roll=isT1&&S\.k!=='moved'&&!\(NV&&NV\.full\), hs=roll\?seq\.filter\(function\(q\)\{ return q\._dd===D1\?q\.hr>=nh:q\.hr<nh; \}\)\.slice\(0,24\)/); // ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-fc-hours: με «Σήμερα 00–23» η λωρίδα δεν είναι οι επόμενες 24 ώρες
  assert.match(F, /h\('span',\{class:'now',style:\{left:'0%'\},text:T\('Τώρα','Now'\)\}\)/);
  assert.match(F, /for\(var wj=0;wj<hs\.length;wj\+=2\)/); assert.match(F, /class:'w'\+\(on\?' on':''\)/);
  assert.match(F, /transform:'rotate\('\+\(\(\(qa\.dir\|\|0\)\+180\)%360\)\+'deg\)'/); // βέλος = προς τα πού φυσά (όπως ο Χάρτης)
  assert.match(F, /strip\.setAttribute\('aria-description'/);
});

test('κουμπιά: «Υπενθύμιση» (outline) + «Ανάλυση ›»· «Πού να πάω» εικονίδιο 44 px· 3 πλακίδια', () => {
  assert.match(F, /h\('button',\{type:'button',class:'btn pri fcadet',text:T\('Ανάλυση ›','Analysis ›'\)/);
  assert.match(F, /class:'fcawhere','aria-label':T\('Πού να πάω','Where to go'\)/);
  assert.match(F, /tiles=h\('div',\{class:'fcatiles',role:'group'\},tl1,tl2,tl3\)/);
  const C = R('v4/refine.css'); assert.match(C, /\.fca \.fcawhere\{position:absolute;top:6px;right:6px;width:44px;height:44px;/);
  assert.match(C, /\.fca \.fcaact \.btn\.fcarem\{background:transparent;border:2px solid var\(--accent\)/);
});
