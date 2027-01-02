/* m-watch-return α (brief claude/alkyon-m-watch-return-brief-2026-12-24.md §2, Dinos 24/12 16:34 «Ναι σε όλα», 25/12 06:24 «Ναι σε όλα» στο Α· Μ1.43 / Μ1.48):
   έξοδος από το ρολόι δεν δείχνει πουθενά ώρα επιστροφής που δεν έδωσε κανείς, και καμία έξοδος με κλειστή ειδοποίηση δεν γράφει «✓ Ειδοποίηση ενεργή».
   Η συμπεριφορά στην οθόνη ελέγχεται στην ενότητα «m-watch-return α» του tests/run.py· εδώ τα σημεία που δεν φαίνονται εκεί. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8'), t=R('v4/trip.js');
test('ο κανόνας: από το ρολόι ΚΑΙ κλειστή ειδοποίηση· αν ανοίξει ειδοποίηση (β1) η ώρα ξαναφαίνεται', ()=>{
  assert.match(t,/function wNoDue\(s\)\{ return !!\(s&&s\.fromWatch&&s\.noAlert\); \}/); assert.match(t,/function late\(s\)\{ return s\.active&&!wNoDue\(s\)&&Date\.now\(\)>s\.due; \}/); });
test('κανένα «✓ Ειδοποίηση ενεργή» σε έξοδο με κλειστή ειδοποίηση· μετά από SOS η γραμμή γυρίζει στο κανονικό', ()=>{
  const i=t.indexOf("if(d&&d.active&&d.noAlert&&!d.sosAt) return {ok:false,off:true"), j=t.indexOf("return {ok:true,t:T('✓ Ειδοποίηση ενεργή: '"); assert.ok(i>0&&j>i);
  /* έξοδος από ρολόι: πρώτη γραμμή του contactLine, πριν από «✗ Χωρίς λογαριασμό / επαφή: μόνο υπενθύμιση στο κινητό» (υπενθύμιση δεν υπάρχει) */
  const k=t.indexOf("if(d&&d.active&&d.fromWatch&&d.noAlert&&!d.sosAt) return {ok:false,off:true"), n=t.indexOf("if(!logged) return {ok:false"); assert.ok(k>0&&k<n); assert.ok(!/Χωρίς ειδοποίηση καθυστέρησης/.test(t)); assert.match(t,/var dueKey=null;/);
  assert.match(t,/noal\?T\('Τέλος εξόδου\.','Ends the trip\.'\):T\('Τέλος εξόδου· σταματά η ειδοποίηση της επαφής\.'/); });
test('υπενθυμίσεις κινητού, ερώτηση «γύρισες;», παράταση και φύλλο ώρας δεν τρέχουν σε έξοδο από το ρολόι', ()=>{
  assert.match(t,/act=!!\(s\.active&&!s\.sosAt&&!wNoDue\(s\)\)/); assert.match(t,/function dueCheck\(\)\{ var s=load\(\); if\(!s\.active\|\|wNoDue\(s\)\|\|/);
  assert.match(t,/function extTo\(min\)\{ var s=load\(\); if\(!s\.active\|\|wNoDue\(s\)\) return Promise\.resolve\(null\);/); assert.match(t,/function dueSheet\(\)\{ var s=load\(\); if\(!s\.active\|\|wNoDue\(s\)\) return;/); });
test('το πλάνο και το χειροκίνητο SOS δεν γράφουν ώρα επιστροφής που δεν δηλώθηκε· το τέλος ξεχασμένης εξόδου δεν τη χρησιμοποιεί', ()=>{
  assert.match(t,/if\(kind==='sos'&&wNoDue\(s\)\) t=T\('ΒΟΗΘΕΙΑ \(Alkyon\): είμαι έξω για ψάρεμα και χρειάζομαι βοήθεια'/); assert.match(t,/else if\(wNoDue\(s\)\) t=T\('Σχέδιο εξόδου \(Alkyon\): ψαρεύω'[^\n]*Η εφαρμογή δεν θα σε ειδοποιήσει αν αργήσω/);
  assert.match(t,/s\.due&&s\.due>s\.start&&!wNoDue\(s\)\?s\.due:s\.start\+6\*3600000/); });
test('η εσωτερική ώρα μένει για το SOS (pushTrip και sos() ανέγγιχτα)· οι άλλες οθόνες δεν τη δείχνουν', ()=>{
  assert.match(t,/function sos\(\)\{\n  var s=load\(\); s\.due=Date\.now\(\)-60000; s\.sosAt=Date\.now\(\); s\.sosU=pushUid\(\); gLive\(s\); save\(s\);/ /* δηλωμένη αλλαγή DOT-M14-REVIEW-01 */); assert.match(t,/start\(\{id:String\(tid\),start:startMs,fromWatch:1,due:Date\.now\(\)\+8\*3600e3,notify:false,lure:lure\}\)/);
  assert.match(R('v4/shell.js'),/if\(!s\|\|!s\.due\|\|\(s\.fromWatch&&s\.noAlert\)\) return \['',false\];/); assert.match(R('v4/smart.js'),/ts\.due&&!\(ts\.fromWatch&&ts\.noAlert\)&&ts\.due>now/);
  assert.match(R('v4/bigtrip.js'),/if\(s&&s\.due&&!\(s\.fromWatch&&s\.noAlert\)\)/); assert.equal(R('v4/map-view.js').split("ts.due&&!(ts.fromWatch&&ts.noAlert)?ts.due:null").length,3); });
test('κείμενα ΕΛ / EN όπως στο brief', ()=>{ assert.match(t,/⌚ Έξοδος από το ρολόι: αν αργήσεις, δεν ειδοποιείται κανείς\. Πες σε κάποιον πότε γυρνάς\.','⌚ Watch trip: if you’re late, no one is alerted\. Tell someone when you’ll be back\./); assert.match(t,/T\('Χωρίς ειδοποίηση επαφής','Contact alert off'\)/); });
