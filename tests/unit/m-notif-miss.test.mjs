// m-notif-miss (Μ4.27 · Dinos 27/12/2026 09:26 «Ναι», Ε4.15–Ε4.19): ειδοποιήσεις ψαρέματος όταν λείπει το κύμα, οι ριπές ή η πρόγνωση καταιγίδας.
// Ο κανόνας ζει ΜΟΝΟ μέσα στο checkPlaces· το safeWith, το getForecast, ο Δείκτης και το PF δεν αλλάζουν. Τα πραγματικά μηνύματα: m-notif-miss-func.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const rd = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const fj = rd('forecast.js'), av = rd('v4/alerts-view.js'), css = rd('v4/app.css');
const cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const body = cut(fj, 'async function checkPlaces(cfg,fetchFn){', 'g.AlkClosed=');

test('miss: το safeWith και το PF δεν άλλαξαν· ο κανόνας είναι μόνο μέσα στο checkPlaces και κλειστός στη legacy διαδρομή', () => {
  assert.match(fj, /const safeWith=L=>h=>h\.wind<=L\.wind&&\(h\.wave==null\|\|h\.wave<=L\.wave\)&&\(h\.gust==null\|\|h\.gust<=L\.gust\)&&\(h\.code==null\|\|h\.code<CFG\.storm\.code\);/, 'το safeWith το διαβάζουν σελίδα, ρολόι, golden: ίδιο');
  assert.doesNotMatch(cut(fj, 'g.PF={', '};'), /unkOf|unkTx|numOk/);
  assert.match(body, /const unkOf=\(d,win,fw\)=>\{ if\(cfg\.legacy\|\|!d\|\|!d\.hours\|\|!win\) return null;/);
  assert.match(body, /const numOk=v=>typeof v==='number'&&isFinite\(v\)/, 'αριθμός, όχι «!= null» (null <= όριο βγαίνει αληθές)');
  assert.match(body, /e=Math\.min\(23,win\.e\+2\)/, 'ως 2 ώρες μετά το διάστημα, χωρίς να περνά τη μέρα');
  assert.match(body, /if\(!h\)\{ if\(!tail\) m\.hrs=1; else m\.Thrs=1; continue; \}/, 'ώρα που λείπει ολόκληρη');
  assert.match(body, /if\(tail&&h\.safe===false\)\{ over=true; continue; \}/, 'γνωστή υπέρβαση μετά το διάστημα πριν από το «άγνωστο»');
  assert.match(body, /if\(!fw&&!numOk\(h\.wave\)\) m\[P\+'wave'\]=1;/, 'κύμα μόνο εκτός γλυκού νερού');
});

test('miss: φίλτρο στην πηγή των καλών ημερών, πριν γεμίσουν τα todayGood / wkGood / tmrGood / nextGood του server', () => {
  const i = body.indexOf('gd=gd.filter(g=>{ const u=unkOf(g.d,g.win,FW);'), j = body.indexOf('for(const g of gd){ if(g.date===fc.nowLocal.slice(0,10)');
  assert.ok(i > 0 && j > i, 'το φίλτρο είναι πριν από τον βρόχο που γεμίζει τα πεδία');
  assert.match(body, /const FW=LAKE\|\|!!p\.fw;/); assert.match(body, /const X=\{lake:FW,/, 'και η «Καλή θάλασσα» βλέπει το σημείο γλυκού νερού');
  assert.match(fj, /return \{unk:unk\.length\?unk:undefined/);
});

test('miss: ήδη ανακοινωμένη μέρα: πρώτα η γνωστή υπέρβαση, μετά το άγνωστο· δεύτερη λήψη στον ίδιο έλεγχο, δικό του κλειδί, η νύχτα το αφήνει να περάσει', () => {
  const a = body.indexOf("if(bad){ changes.push({type:'goodx'"), b = body.indexOf("if(!cfg.legacy&&!notified[xk]&&d.date===tmr&&nowH>=19&&d.safe&&d.win&&d.best>=thr-5&&unkOf(d,d.win,FW)){ const uk=p.id+':du:'+d.date; if(notified[uk]) continue;");
  assert.ok(a > 0 && b > a, '«πάνω από τα όριά σου» κρίνεται πριν από το «δεν ξέρουμε»');
  assert.match(body, /const again=async\(lat,lon,o,date,fw,win,nm\)=>\{ let d2=null; try\{ const f2=await getForecast\(lat,lon,fetchFn,o\);/, 'η πρόγνωση ζητιέται ξανά πριν από το ⚠️ (ο server ξανακοιτά ανά ~3 ώρες, δύο έλεγχοι δεν χωρούν σε ένα βράδυ)');
  assert.doesNotMatch(body, /twice\(|uMark|:u1:/);
  assert.match(body, /if\(r&&r\.d\)\{ Object\.assign\(d,r\.d\);/, 'αν τα στοιχεία ήρθαν, η μέρα κρίνεται με τα φρέσκα'); assert.match(body, /if\(!d\.safe&&d\.why==='unsafe'\) changes\.push\(\{type:'goodx',place:p,key:xk,/, 'και αν βγαίνουν πάνω από τα όρια, η προειδοποίηση φεύγει στον ίδιο έλεγχο');
  assert.match(body, /if\(aw&&!notified\[uk\]&&nowH>=aw\.s-2&&nowH<=aw\.e&&unkOf\(d,aw,FW\)\)\{ const r=await again\(p\.lat,p\.lon,FO,d\.date,FW,aw,p\.name\); if\(r&&r\.u\)\{ unks\.push\(\{type:'goodunk',place:p,key:uk,date:d\.date,today:true,miss:r\.u\}\)/, 'ίδια μέρα: με το διάστημα που ανακοινώθηκε, ως το τέλος του');
  assert.match(body, /goods\.concat\(dgOld\)\.forEach\(i=>\{ if\(i\.win&&i\.place&&!cfg\.legacy\) notified\[i\.place\.id\+':w:'\+i\.date\]=i\.win\.s\+'-'\+i\.win\.e; \}\);/);
  assert.match(body, /ku=unks\.filter\(ok\)/); assert.match(body, /dgNew,dgOld,unks\]\.forEach\(a=>\{ a\.length=0; \}\)/);
  assert.match(body, /seaX,seaEve,seaAm,unks\);/, 'τα κλειδιά du: σημειώνονται μαζί με τα άλλα');
  assert.match(body, /if\(tail&&h\.safe===false\)\{ over=true; continue; \}/);
  assert.doesNotMatch(cut(body, 'const unkTx=', 'const unkFull='), /ασφαλ|\bsafe\b/i);
  assert.match(rd('safety-job.mjs'), /const stale = new Date\(Date\.now\(\) - 3 \* 3600e3\)\.toISOString\(\);/, 'αν αλλάξει ο ρυθμός ελέγχου του server, ξαναδές τον κανόνα');
});

test('miss σελίδα: σημείωση ανά τοποθεσία, σημάδι γλυκού νερού μόνο από τον χρήστη, νέα διατύπωση της νυχτερινής επιλογής', () => {
  assert.match(av, /if\(p\.fw&&p\.id!=='gps'\) o\.fw=1;/); assert.match(av, /p\.watch!==false,p\.pl\|\|0,p\.fw\|\|0\]/, 'αλλαγή του σημαδιού φτάνει στον server');
  assert.match(av, /\[closedNote\(\),missNote\(\),moL,lbl\(thr\)\]/); assert.match(av, /lake:lake\|\|!!x\.p\.fw/);
  assert.equal((av.match(/setFw\(/g) || []).length, 3, 'ορισμός + δύο κουμπιά· πουθενά αυτόματα');
  assert.match(av, /spot:m\.length===1&&m\[0\]==='wave'&&/, 'το κουμπί «Είναι λίμνη ή φράγμα» μόνο όταν λείπει μόνο το κύμα, σε όλες τις μέρες');
  assert.match(av, /βγει πάνω από τα όριά μου ή λείψουν τα στοιχεία της/); assert.match(av, /goes above my limits or its forecast data go missing/);
  assert.doesNotMatch(cut(av, 'function missOf(', 'function nightOn('), /ασφαλ[έή]ς|\bsafe\b/i);
  assert.match(css, /\.almiss \.btn\{min-height:44px\}/);
});

test('miss μηνύματα: πραγματικά μηνύματα από το checkPlaces για κάθε περίπτωση (m-notif-miss-func.mjs)', () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('./m-notif-miss-func.mjs', import.meta.url))], { encoding: 'utf8', timeout: 180000 });
  const pass = (out.match(/^PASS /gm) || []).length, fail = out.split('\n').filter(l => /^FAIL /.test(l));
  assert.deepEqual(fail, []); assert.ok(pass >= 85, 'PASS ' + pass); assert.match(out, /\nDONE/);
});
