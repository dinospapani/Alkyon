// m-notif-s3a (Dinos 24/12/2026 02:34 «ναι» στις 6 ερωτήσεις του Βήματος 3): λιγότερα μηνύματα και μονάδες του χρήστη.
// Μόνο κείμενο και ομαδοποίηση· όρια, υπολογισμοί και Δείκτης δεν αλλάζουν (το golden του score-parity μένει).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const fj = fs.readFileSync(new URL('../../forecast.js', import.meta.url), 'utf8');
const av = fs.readFileSync(new URL('../../v4/alerts-view.js', import.meta.url), 'utf8');
const cut = (a, b) => fj.slice(fj.indexOf(a), fj.indexOf(b, fj.indexOf(a)));
const ctx = {}; vm.runInNewContext('const bft=w=>[1,4,7,11,17,22,28,34,41,48,56,64].filter(x=>x<=w).length;\n' + cut('function unitFmt(u,en){', 'function unitsOf(cfg){') + cut('function unitsOf(cfg){', 'function whyGood(') + '\nthis.unitFmt=unitFmt; this.unitsOf=unitsOf;', ctx);

test('s3a μονάδες: χωρίς ρύθμιση → Bft, m, °C όπως πριν', () => {
  const F = ctx.unitFmt(null, false);
  assert.equal(F.wind(19), '5 Bft'); assert.equal(F.wave(1.24), '1,2 m'); assert.equal(F.temp(21.4), '21°C'); assert.equal(F.lim(30), '30 kn');
  assert.equal(ctx.unitFmt(undefined, true).wave(1.24), '1.2 m');
});

test('s3a μονάδες (Ε4.3 β): Bft πάντα μπροστά, η μονάδα του χρήστη σε παρένθεση· κύμα και θερμοκρασία στη μονάδα του', () => {
  assert.equal(ctx.unitFmt({ wind: 'kn' }, false).wind(19), '5 Bft (19 kn)');
  assert.equal(ctx.unitFmt({ wind: 'kmh' }, false).wind(19), '5 Bft (35 km/h)');
  assert.equal(ctx.unitFmt({ wind: 'ms' }, false).wind(19), '5 Bft (9,8 m/s)');
  assert.equal(ctx.unitFmt({ wind: 'mph', wave: 'ft', temp: 'f' }, true).wind(19), '5 Bft (22 mph)');
  const US = ctx.unitFmt({ wind: 'mph', wave: 'ft', temp: 'f' }, true);
  assert.equal(US.wave(1.2), '3.9 ft'); assert.equal(US.temp(20), '68°F'); assert.equal(US.lim(30), '35 mph');
});

test('s3a μονάδες: μόνο τιμές από κλειστή λίστα· τα όρια γράφονται ακριβώς, όχι σε Bft', () => {
  const F = ctx.unitFmt({ wind: '<b>', wave: 'yards', temp: 'k' }, false);
  assert.equal(F.wind(19), '5 Bft'); assert.equal(F.wave(1), '1,0 m'); assert.equal(F.temp(20), '20°C');
  assert.equal(JSON.stringify(F.cfg), JSON.stringify({ wind: 'bft', wave: 'm', temp: 'c' }));
  assert.equal(ctx.unitFmt({ wind: 'bft' }, false).lim(30), '30 kn', '«≤ 7 Bft» θα έδειχνε όριο ως 33 kn');
  assert.equal(ctx.unitFmt({ wind: 'kn' }, false).lim(30), '30 kn');
});

test('s3a μονάδες: έρχονται από cfg.units (κινητό) ή places[].u (server)', () => {
  assert.equal(ctx.unitsOf({ units: { wind: 'kn' } }).wind, 'kn');
  assert.equal(ctx.unitsOf({ places: [{ id: 'a' }, { id: 'b', u: { wind: 'mph' } }] }).wind, 'mph');
  assert.equal(ctx.unitsOf({ places: [{ id: 'a', u: 'kn' }] }), null);
  assert.equal(ctx.unitsOf({}), null);
  const body = cut('async function checkPlaces(cfg,fetchFn){', 'g.PF={');
  assert.match(body, /const UF=unitFmt\(unitsOf\(cfg\),en\);/);
  assert.doesNotMatch(body, /bft\([^)]*\)\+' Bft'/, 'κανένα σταθερό «Bft» στα κείμενα του ελέγχου');
  assert.doesNotMatch(body, /toFixed\(1\)\.replace\('\.',en\?'\.':','\)\+' m'/, 'κανένα σταθερό « m» για κύμα');
  assert.match(av, /var uu=unitsCfg\(\); if\(uu\) p\.u=uu;/); assert.match(av, /units:unitsCfg\(\)\|\|undefined/);
  assert.match(av, /ls\.get\('alkyon-limits',null\),unitsCfg\(\),frontOn\(n\),nightOn\(n\)\]\); \}/ /* m-notif-s3b (δηλωμένο): + η νυχτερινή επιλογή */, 'αλλαγή μονάδων ξαναστέλνει τις ρυθμίσεις');
});

test('s3a ομαδοποίηση: «Άλλαξε η πρόγνωση» και «Αύριο καλή μέρα» ένα μήνυμα για όλες τις τοποθεσίες, κλειδιά ανά τοποθεσία', () => {
  const body = cut('async function checkPlaces(cfg,fetchFn){', 'g.PF={');
  assert.doesNotMatch(body, /changes\.forEach\(i=>\{ const d=i\.d, tx=/); assert.doesNotMatch(body, /eves\.forEach\(i=>\{ const tx=/);
  assert.ok(body.includes("msgs.push({kind:'good',key:changes.map(x=>x.key).sort().join('|').slice(0,180)")); assert.ok(body.includes("msgs.push({kind:'good',key:DG.map(x=>x.key.indexOf(':eve:')>=0?x.key:x.place.id+':eve:'+x.date).sort().join('|').slice(0,180)"), 'm-notif-s3b: το βραδινό «Αύριο», ένα μήνυμα, κλειδί με :eve: (ο server δεν στέλνει και «🌙»)');
  assert.match(body, /items\.forEach\(i=>\{notified\[i\.key\]=1;\}\);/, 'η κατάσταση γράφεται ανά τοποθεσία και μέρα: νέα επιδείνωση αλλού στέλνει νέο μήνυμα');
  assert.match(body, /lateEve\.forEach\(k=>\{ notified\[k\]=1; \}\);/, 'όχι ξανά στις 22:00');
  { const blk = body.slice(body.indexOf('const chTx=i=>'), body.indexOf('/* m-notif-d1: μηνύματα «Καλή θάλασσα»')); assert.ok(blk.length > 800); assert.doesNotMatch(blk, /'\s?·?\s?\+'\+more/, 'ποτέ «+2»: λέξεις («και 2 ακόμη»)'); }
  assert.match(body, /t\(' και '\+more\+' ακόμη',' and '\+more\+' more'\)/); assert.match(body, /body:\(more\?nm\+': '\+chTx\(worst\)/, 'ονόματα όλων και τα νούμερα της χειρότερης');
});

test('s3a μέτωπα νερού: κλειστά από προεπιλογή για νέους, ανοιχτά για όσους είχαν ήδη ειδοποιήσεις· λέξεις', () => {
  assert.match(av, /function frontOn\(n\)\{ return \(n\|\|nt\(\)\)\.front===true; \}/);
  assert.match(av, /if\(o\.fv!==2\)\{ if\(o\.on&&o\.front===undefined\) o\.front=true; o\.fv=2; \} return o; \}/); assert.match(av, /addEventListener\('alkyon-units',/);
  assert.doesNotMatch(av, /front!==false/);
  for (const f of ['../../v4/opps.js', '../../v4/spotbest.js']) { const s = fs.readFileSync(new URL(f, import.meta.url), 'utf8'); assert.doesNotMatch(s, /T\('[^']*ασφαλ[ήέ]ς|T\('[^']*','[^']*\bsafe\b/); assert.match(s, /μέσα στα όριά σου/); }
});

test('s3a λειτουργικά: πραγματικά μηνύματα από το checkPlaces (μονάδες, ένα «Άλλαξε η πρόγνωση», ένα «Αύριο καλή μέρα», όχι επανάληψη στις 22:00)', async () => {
  const { spawnSync } = await import('node:child_process'); const { fileURLToPath } = await import('node:url');
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./m-notif-s3a-func.mjs', import.meta.url))], { encoding: 'utf8' });
  const out = String(r.stdout || '') + String(r.stderr || ''), pass = (out.match(/^PASS /gm) || []).length, fail = out.split('\n').filter(l => /^FAIL |CANNOT CONSTRUCT/.test(l));
  assert.equal(r.status, 0, fail.join(' | ') || out.slice(-400)); assert.deepEqual(fail, []); assert.ok(pass >= 20, 'έλεγχοι που πέρασαν: ' + pass);
  assert.match(out, /BODY : Λεμεσός, Λάρνακα: Η θάλασσα πλέον βγαίνει πάνω από τα όριά σου/, 'τα ονόματα όλων των τοποθεσιών στο σώμα');
  assert.match(out, /Bft \(\d+ kn\)/, 'Bft μπροστά, κόμβοι σε παρένθεση');
});
