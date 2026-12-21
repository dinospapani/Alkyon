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
