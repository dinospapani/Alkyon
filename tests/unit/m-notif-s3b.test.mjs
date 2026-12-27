// m-notif-s3b (Dinos 24/12/2026 02:34 «ναι», 05:54, 06:00 «Ναι και στα 2», 06:02 «Α»): ένα βραδινό μήνυμα «Αύριο» και νυχτερινή ειδοποίηση με επιλογή.
// Μόνο ποια μηνύματα φεύγουν και με ποια λόγια· όρια, υπολογισμοί και Δείκτης δεν αλλάζουν (το golden του score-parity μένει, με δηλωμένη τη διαφορά).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const rd = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const fj = rd('forecast.js'), av = rd('v4/alerts-view.js'), sw = rd('sw.js'), sj = rd('safety-job.mjs');
const body = fj.slice(fj.indexOf('async function checkPlaces(cfg,fetchFn){'), fj.indexOf('g.PF={'));

test('s3b βραδινό «Αύριο»: ένα μήνυμα, κλειδί με :eve:, μία φορά το βράδυ, ποτέ «ασφαλές»', () => {
  assert.ok(body.includes("const DG=dgSent?[]:dgOld.concat(dgNew).filter(x=>x.win&&x.d&&x.d.hours);")); assert.match(body, /if\(dgSent\)\{ eves\.length=0; dgOld\.length=0; \}\n  const items=/, 'αν έφυγε ήδη απόψε, καμία υπενθύμιση δεν σημειώνεται χωρίς μήνυμα');
  assert.ok(body.includes("if(DG.length){ notified['dg:'+dgTmr]=1;"), 'μία φορά ανά βράδυ');
  assert.ok(body.includes("DG.map(x=>x.key.indexOf(':eve:')>=0?x.key:x.place.id+':eve:'+x.date)"), 'ο server δεν στέλνει και «🌙 Καλό ψάρεμα αύριο»');
  assert.doesNotMatch(body, /'Αύριο καλή μέρα'|'Good day tomorrow'|'Αύριο καλή θάλασσα'|'Good sea tomorrow'/, 'τα παλιά βραδινά δεν υπάρχουν πια');
  const blk = body.slice(body.indexOf('const DG=dgSent'), body.indexOf('/* m-notif-d1: μηνύματα «Καλή θάλασσα»')); assert.ok(blk.length > 1500);
  assert.doesNotMatch(blk, /ασφαλ|[^a-z]safe[^a-zH]/i); assert.match(blk, /Θάλασσα μέσα στα όριά σου: /); assert.match(blk, /πάνω από το όριό σου \(/);
  assert.match(blk, /I\.gOver\?'':t\('Θάλασσα μέσα στα όριά σου: '/, 'με ριπές πάνω από το όριο ποτέ «μέσα στα όριά σου»');
  assert.match(blk, /\(I\.cut&&I\.cut\.inW\)\?span\(x\.win\)\+' '\+cutW\(I\.cut\)/, 'ριπές μέσα στο διάστημα: χωρίς «καλό ψάρεμα», με ριπές, όριο και Δείκτη'); assert.match(blk, /t\('Δείκτης ψαρέματος ','Fishing score '\)/);
  assert.match(blk, /b>=59\?t\('Πολύ καλό ψάρεμα','Very good fishing'\):t\('Καλό ψάρεμα','Good fishing'\)/);
  assert.match(blk, /\(a\.I\.cut\?1:0\)-\(b\.I\.cut\?1:0\)\|\|b\.best-a\.best/, 'μπροστά η καλύτερη με θάλασσα μέσα στα όρια');
});

test('s3b νυχτερινή: μόνο «πάνω από τα όρια» για σήμερα / αύριο, η κατάσταση γυρίζει πίσω', () => {
  assert.match(body, /snapN=cfg\.onlyNight\?Object\.assign\(\{\},cfg\.notified\|\|\{\}\):null/);
  assert.match(body, /kc=changes\.filter\(i=>i\.why==='unsafe'&&ok\(i\)\)/); assert.match(body, /Object\.assign\(notified,snapN\); \/\* m-notif-miss:[^\n]*?\*\/ Object\.keys\(uMark\)[^\n]*? \}\); \}/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-miss: μετά την επαναφορά κρατιούνται μόνο τα σημάδια «πρώτος άγνωστος έλεγχος» */
  assert.match(body, /d\.date<nowD\|\|\(d\.date===nowD&&!cfg\.onlyNight\)\) continue;/); assert.match(body, /:d\.date===nowD\?\(\(!d\.safe&&d\.why==='unsafe'\)\?'unsafe':null\)/ /* m-notif-closed (δηλωμένο): μπροστά μπήκε η περίπτωση «κλειστή μέρα» */, 'για τη σημερινή μόνο «πάνω από τα όρια»: όχι «έπεσε ο δείκτης», όχι «νύχτωσε»');
  assert.match(body, /if\(cfg\.front&&!cfg\.onlyPlans&&!cfg\.onlyNight\)/); assert.match(body, /if\(area&&!cfg\.onlyPlans&&!cfg\.onlyNight&&!areaDone/);
});

test('s3b επιλογή στην «Ησυχία τη νύχτα»: κλειστή από προεπιλογή, μόνο με ανοιχτή ησυχία, φτάνει σε κινητό και server', () => {
  assert.match(av, /function nightOn\(n\)\{ n=n\|\|nt\(\); return n\.quiet!==false&&n\.night===true; \}/);
  assert.match(av, /checked:n\.night===true,disabled:n\.quiet===false/); assert.match(av, /quiet:n\.quiet!==false,night:nightOn\(n\),/); assert.match(av, /p\.night=nightOn\(n\)\?'on':'off';/);
  assert.match(av, /unitsCfg\(\),frontOn\(n\),nightOn\(n\)\]\); \}/, 'η αλλαγή φτάνει στον server');
  assert.match(av, /T\('Να με ειδοποιείς τη νύχτα αν η αυριανή μέρα βγει πάνω από τα όριά μου ή λείψουν τα στοιχεία της','Notify me at night if tomorrow goes above my limits or its forecast data go missing'\)/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-notif-miss (Ε4.19 α, Dinos 27/12/2026 09:26): η ίδια επιλογή καλύπτει και την απώλεια στοιχείων */
  assert.match(av, /Το αν θα ακουστεί εξαρτάται από τις ρυθμίσεις του κινητού σου/);
});

test('s3b αρχεία της Κύριας (δηλωμένες μικρές αλλαγές, Dinos 24/12/2026 06:02 «Α»): sw.js και safety-job.mjs', () => {
  assert.match(sw, /if \(cfg\.night === true\) cfg\.onlyNight = true; else \{ if \(!\(cfg\.plans && cfg\.plans\.length\)\) return; cfg\.onlyPlans = true; \}/);
  assert.match(sw, /delete cfg\.onlyPlans; delete cfg\.onlyNight; await writeCfg\(cfg\);/);
  assert.match(sj, /const nightOn = quietNow && !!\(r\.places \|\| \[\]\)\.find\(p => p && p\.night === 'on'\);/);
  assert.match(sj, /if \(quietNow && !plans\.length && !nightOn\) \{ stats\.quiet/); assert.match(sj, /onlyPlans: quietNow && !nightOn, onlyNight: nightOn,/);
  assert.match(sj, /if \(to7 > 0 && to7 < 180\) nightBack = \(180 - to7\) \* 60e3;/, 'ο πρωινός έλεγχος δεν μετατίθεται'); assert.match(sj, /planToday \? 170 \* 60e3 : nightBack/);
  assert.match(sj, /\|\| !!res\.notified\['dg:' \+ mg\.date\]/, 'το «🌙» δεν φεύγει όταν έχει φύγει το βραδινό');
});

test('s3b λειτουργικά: πραγματικά μηνύματα (βραδινό 🎣 / ⚠️ / 🌊, ΕΛ/EN, μονάδες, μήκη, νύχτα)', async () => {
  const { spawnSync } = await import('node:child_process'); const { fileURLToPath } = await import('node:url');
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./m-notif-s3b-func.mjs', import.meta.url))], { encoding: 'utf8' });
  const out = String(r.stdout || '') + String(r.stderr || ''), pass = (out.match(/^PASS /gm) || []).length, fail = out.split('\n').filter(l => /^FAIL /.test(l));
  assert.equal(r.status, 0, fail.join(' | ') || out.slice(-400)); assert.deepEqual(fail, []); assert.ok(pass >= 35, 'έλεγχοι που πέρασαν: ' + pass);
  assert.match(out, /🎣 Αύριο [Α-Ωά-ώ]+ · Λάρνακα και 2 ακόμη/); assert.match(out, /σενάριο ⚠️: στήθηκε/); assert.match(out, /🌊 Tomorrow [A-Za-z]+ · Λεμεσός and 1 more/);
});
