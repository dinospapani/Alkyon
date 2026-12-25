// m-tk-lossn (Εξοπλισμός · Dinos 25/12/2026 07:16 «Ναι», brief claude/alkyon-m-tk-lossn-brief-2026-12-25.md v3): «Έχασα εξοπλισμό» με πλήθος.
// Η συμπεριφορά (απόθεμα, Αναίρεση, ανάκαμψη, δύο μέρη) δοκιμάζεται στην ενότητα «m-tk-lossn» του tests/run.py· εδώ καρφώνονται οι κανόνες στον κώδικα.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const BF = R('v4/bite-form.js'), TC = R('v4/tackle-core.js'), TR = R('v4/trip.js'), LV = R('v4/log-view.js'), LA = R('v4/lure-adv.js'), ST = R('v4/store.js');

test('καθολικό: το all δίνει όλα τα id ή null, κανένα μέρος / κουτί αρνητικό, κάθε γεγονός με lid· χωρίς all όπως πριν', () => {
  assert.match(TC, /if\(o\.all\) return adjAll\(it,d,o\); \/\* m-tk-lossn \*\//);
  assert.match(TC, /ks\.forEach\(function\(k\)\{ if\(!\(need>0\)\) return; var n=Math\.min\(need,bx\[k\]\);[^\n]*return need>0\?null:out; \}/, 'παίρνει μόνο ό,τι έχει κάθε μέρος· αν δεν φτάνει, null');
  assert.match(TC, /if\(bad\)\{ ids\.forEach\(function\(j\)\{ addEv\(\{id:nid\('r',it\.id\),k:'rev',tk:it\.id,of:j\}\); \}\); mirror\(it\.id\); return null; \}/, 'μερική αποτυχία: αναίρεση των προηγουμένων');
  assert.match(TC, /if\(o\.lid\) e\.lid=String\(o\.lid\);/);
  assert.match(TC, /if\(isPlT\(it\)&&!o\.box&&d<0\)\{ var parts=plExt\(it,ledger\(it\),d\), first=null;/, 'ο δρόμος χωρίς all δεν άλλαξε');
});

test('απώλεια: σειρά εκκρεμής → γεγονότα → «Χάθηκαν» → έξοδος → σβήσιμο εκκρεμούς· εκτός συγχρονισμού', () => {
  const f = BF.slice(BF.indexOf('function lossDo('), BF.indexOf('function lossUndo('));
  const i = s => { const k = f.indexOf(s); assert.ok(k >= 0, s); return k; };
  assert.ok(i("if(!lpSet({lid:lid,trip:o.trip||null,ev:{},lost:lostD,base:base})) return {err:'fail'};") < i("K.adj(it,-amt,{why:'lost',all:true,lid:lid})"));
  assert.ok(i("K.adj(it,-amt,{why:'lost',all:true,lid:lid})") < i('if(!lostBump(items[i].id,lostD[items[i].id])){ back(lostD); return {err:\'fail\'}; }'));
  assert.match(f, /ev2\._x=K\?K\.byLid\(lid\):\[\];/, 'η αναίρεση πιάνει και ό,τι γεγονός έχει το lid'); assert.match(f, /if\(lossRoll\(ev2,ld,ld\?base:null\)\) lpSet\(null\);/);
  assert.ok(i('if(!lostBump(items[i].id,lostD[items[i].id])){') < i('ok=!!B.trip.loss.add(e);'));
  assert.ok(i('ok=!!B.trip.loss.add(e);') < f.lastIndexOf('lpSet(null);'));
  assert.match(f, /if\(have!=null&&have>0&&x\.n>have\) return \{err:'changed',id:x\.id,want:x\.n,have:have\};/, 'όχι σιωπηλό κόψιμο');
  assert.doesNotMatch(ST.match(/var SETS=\[[^\]]*\]/)[0], /alkyon-tkloss-pend/, 'η εκκρεμής δεν συγχρονίζεται');
  assert.match(BF, /var LPK='alkyon-tkloss-pend';/);
});

test('✕ / Αναίρεση με lid· γεγονός που λείπει → τίποτα· παλιές εγγραφές: μόνο η συγκεκριμένη', () => {
  assert.match(BF, /if\(miss\) return \{err:'sync'\};/);
  assert.match(BF, /var todo=evs\.filter\(function\(j\)\{ return !K\|\|!K\.reversed\(j\); \}\); if\(!todo\.length\) return;/, 'γεγονός που αναιρέθηκε ήδη (άλλο κινητό) δεν ξαναεπιστρέφει'); assert.match(BF, /if\(first&&!lostBump\(id,-dn\)\)\{ bad=true; return; \}/);
  assert.match(BF, /if\(bad\) return \{err:'fail'\};/, 'επιστροφή που δεν γράφτηκε: η απώλεια μένει'); assert.match(BF, /if\(!gone\)\{ if\(e\.lid\) bump\(noev,1\); return \{err:'fail'\}; \}/);
  assert.match(BF, /if\(!e\.lid\) lossAdj\(e\.tk\|\|\[\],1,e\.m\);/, 'παλιές χωρίς lid: ο σημερινός δρόμος');
  assert.match(TR, /s\.tkLoss=s\.tkLoss\.filter\(function\(e\)\{ return typeof t==='string'\?e\.lid!==t:e\.t!==t; \}\); if\(s\.tkLoss\.length===n0\) return false;/);
  assert.match(LV, /var u=B\.tkLoss\.undo\(e\.lid\|\|e,t\.id\); if\(u\.err==='sync'\)/);
});

test('η φόρμα ψαριού δεν αγγίζεται· στατιστικά σε τεμάχια', () => {
  assert.match(BF, /function adjLost\(|adjLost=function|B\.adjLost=/, 'ο δρόμος της φόρμας ψαριού υπάρχει όπως ήταν');
  assert.match(LA, /o\.n\+=lures\.reduce\(function\(q,x\)\{ var n=b\.tkN&&\+b\.tkN\[x\]>1\?Math\.round\(\+b\.tkN\[x\]\):1; return q\+n; \},0\);/);
  assert.match(LV, /water:T\('έπεσε στο νερό','fell overboard'\)/, 'νέα αιτία και στο Ημερολόγιο (Ε-γ)');
});
