// m-safety-1 (21/12/2026) · σχέδιο claude/alkyon-safety-branch1-step0-2026-12-21.md, εφαρμογή πρώτα (χωρίς server / SQL).
// #1 επαφή χωρίς κανάλι → ρητό βήμα στην Έναρξη, γράφει nochan · #7 «Γύρισες στο λιμάνι;» μετρά μόνο όταν απαντηθεί.
// Η συμπεριφορά στην οθόνη ελέγχεται στην ενότητα «m-safety-1» του tests/run.py· εδώ οι κανόνες που δεν πρέπει να χαθούν.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TR = SRC('v4/trip.js'), SM = SRC('v4/smart.js');

test('#1 το βήμα «χωρίς κανάλι» μπαίνει πριν από το GPS και πριν ξεκινήσει η έξοδος', () => {
  const i = TR.indexOf("cls:'tncsheet'"), g = TR.indexOf('if(gpsOff&&!gpsAsked&&B.sheet)'), st = TR.indexOf('if(!Cl()&&bgDue()) beforeGo(args); else start(args);');
  assert.ok(i > 0 && i < g && g < st);
  const cond = TR.slice(TR.lastIndexOf('var d9=load(),', i), i);
  for (const c of ['!ncOk', 'Cl()', 'hasContact(d9)', 'nt.checked', '!chanOk(d9)']) assert.ok(cond.includes(c), c);
});
test('#1 μόνο η «Συνέχεια» ξεκινά· η «Ρύθμιση» ανοίγει την επαφή· κανένα κουμπί δεν είναι πορτοκαλί', () => {
  assert.match(TR, /nb2\.addEventListener\('click',function\(\)\{ ns\.close\(\); ncOk=true; startNoChan=true; go\.click\(\); \}\)/);
  assert.match(TR, /nb1\.addEventListener\('click',function\(\)\{ ns\.close\(\); openContact\(\); \}\)/);
  assert.ok(!/class:'btn full pri tnc/.test(TR));
});
test('#1 nochan γράφεται μόνο με ρητή επιλογή, όχι από ρολόι, και σβήνει στην επόμενη έξοδο', () => {
  assert.ok(TR.includes('delete s.nochan; if(startNoChan&&!o.fromWatch) s.nochan=1; startNoChan=false;'));
  assert.equal(TR.split('startNoChan=true').length - 1, 1);
});
test('#1 ό,τι ανεβαίνει στον server δεν άλλαξε (το nochan μένει τοπικά ώσπου να υπάρξει στήλη)', () => {
  const f = n => { const i = TR.indexOf('function ' + n + '('); return TR.slice(i, TR.indexOf('\nfunction ', i + 1)); };
  assert.ok(!f('pushTrip').includes('nochan'));
});
test('#7 το endAsked δεν μπαίνει πια πριν από την απάντηση', () => {
  assert.ok(!SM.includes('!endAsked){ endAsked=true;'));
  const b = SM.slice(SM.indexOf('m-safety-1 #7'), SM.indexOf('} else atHome=0; }'));
  assert.ok(b.includes('!endAsked&&!endAsking&&endN<2&&now>=endMute'));
  assert.ok(b.includes('if(ans===null){ atHome=Date.now(); return; }'));
  assert.ok(b.includes('endMute=Date.now()+60*60000; if(endN>=2) endAsked=true;'));
  assert.ok(b.includes('if(fin) return; fin=true;'));
});
test('#7 νέα έξοδος μηδενίζει μετρητή και σιωπή', () => {
  assert.ok(SM.includes("B.on('tripstart',function(){ S=load(); endAsked=false; endAsking=false; endN=0; endMute=0; atHome=0;"));
});
test('ChatGPT P1: υπενθύμιση υπόσχεται μόνο με άδεια granted· denied → «μόνο SOS»· άγνωστη → «θέλει ανοιχτές ειδοποιήσεις»', () => {
  assert.ok(TR.includes("cb(v==='granted'?'on':v==='denied'?'off':'unknown')"));
  assert.ok(TR.includes("if(!np9||st==='unknown') return;"));
  const i = TR.indexOf("np9=h('p',{class:'sub asksub tnctx'"), def = TR.slice(i, TR.indexOf('})', i));
  assert.ok(def.includes('θέλει ανοιχτές ειδοποιήσεις') && !def.includes('Θα έχεις μόνο'));
});
test('ChatGPT P1: η ερώτηση θέλει απομάκρυνση ≥ 500 m πρώτα· νέα απομάκρυνση ξαναδίνει τις ερωτήσεις· δεν αγγίζει την ώρα επιστροφής', () => {
  assert.ok(SM.includes('if(d!=null&&d/1.1>=0.5){ if(!awayOk()) awaySet(); if(endN||endAsked||endMute){ endN=0; endMute=0; endAsked=false; } }'));
  assert.ok(SM.includes('if(S.auto&&d!=null&&d/1.1<0.2&&awayOk()){'));
  const b = SM.slice(SM.indexOf('m-safety-1 #7'), SM.indexOf('} else atHome=0; }'));
  assert.ok(!/\.due\b|extTo|pushTrip/.test(b));
});
test('#3 υπενθυμίσεις: Τ−15, Τ πάντα· +⅓ και +⅔ του περιθωρίου μόνο όταν η επαφή όντως ειδοποιείται (κανάλι)', () => {
  assert.ok(TR.includes('on=act&&alertOn(s)&&chanOk(s)'));
  assert.ok(TR.includes('var DUE_IDS=[DUE_ID,DUE_ID+1,DUE_ID+2,DUE_ID+3], DUE_GRACE=15*60000;'));
  assert.ok(TR.includes('if(on) [1,2].forEach('));
  assert.ok(TR.includes("ln.cancel({notifications:DUE_IDS.map(function(i){ return {id:i}; })})"), 'σβήνονται όλες όταν αλλάζει η ώρα ή τελειώνει η έξοδος');
});
test('#3 «Γύρισα» ισχύει μόνο για την ίδια ώρα επιστροφής και για ενεργή έξοδο', () => {
  assert.ok(TR.includes("else if(a.actionId==='back'&&same) setTimeout(function(){ if(ok()) back(); else dueSheet(); },400);")); /* δηλωμένη αλλαγή DOT-M14-REVIEW-01 */ /* ξαναελέγχεται και μετά την αναμονή· εκτελείται στο m14-trip-ack */
  assert.ok(TR.includes("return !!z.active&&z.id===x.id&&x.g===tripGen(z)&&+x.due===dueFor(z)&&(x.req==null||+x.req===z.due)&&pushUid()===u0; }, same=ok();"));
});
test('#2 προειδοποίηση και δοκιμή μόνο στην εγκατεστημένη εφαρμογή· η δοκιμή δεν στέλνει τίποτα χωρίς άδεια', () => {
  assert.ok(TR.includes("if(LNp()){ if(nfSt==='off') lines.push("));
  assert.ok(TR.includes("if(!r||r.display!=='granted'){ fail(); return; }"));
  assert.ok(TR.includes('id:DUE_ID+9'));
});
test('ChatGPT P1 (β): οι υπενθυμίσεις γράφουν απόλυτη ώρα ειδοποίησης, ποτέ «σε Ν′»· σβήνονται και οι εμφανισμένες· τέλος χωρίς σήμα προειδοποιεί', () => {
  const i = TR.indexOf('function duePlan(s,on){'), b = TR.slice(i, TR.indexOf('B.tripDuePlan=', i));
  assert.ok(b.includes("al=hm(s.due+g)") && !/T\('Σε ','In '\)/.test(b));
  assert.ok(TR.includes('function dueClear(ln){') && TR.includes('DUE_IDS.indexOf(+n.id)>=0'));
  assert.ok(TR.includes("var warn=!!(q.onSrv&&alertOn(q)&&chanOk(q));") && TR.includes('z.synced===false'));
});
test('γ: μόνιμη ένδειξη όσο ο server δεν ξέρει το τέλος· ξαναδοκιμάζει κάθε λεπτό· σβήνει μόνο όταν δεν εκκρεμεί τίποτα', () => {
  assert.ok(TR.includes("function endPending(){ var s=load(); if(!Cl()) return 0; var a=(s.id&&!s.active&&s.synced===false&&s.onSrv&&!(s.noAlert&&!s.sosAt)&&tripMine(s,pushUid()))?1:0; return a+((ls.get(PEND,[])||[]).some(function(id){ return pendMine(Cl(),id); })?1:0); }")); /* δηλωμένη αλλαγή DOT-M14-REVIEW-01 */ /* μόνο του συνδεδεμένου */
  assert.ok(TR.includes("if(!endTm) endTm=setInterval(function(){ if(document.hidden) return; retryEnd(); },60000);"));
  assert.ok(TR.includes("setTimeout(endPaint,1200);"), 'και μετά από επανεκκίνηση');
  assert.ok(TR.includes("setTimeout(pendFlush,8000); setTimeout(endPaint,9500);"));
});
