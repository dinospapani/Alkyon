/* 2/12/2026 (Dinos): Furuno στην εισαγωγή, «Διάστημα» σε κουτί, φόρμα εξοπλισμού (χωρίς autofocus, καθάρισμα στοιχείων βιβλιοθήκης),
   μπάρα χάρτη χωρίς στρώμα, «Εδώ ›» κάτω από τον σταυρό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function imp() {
  const c = { window: { AK: { T: a => a, EN: false, h: () => ({}), ls: { get: (k, d) => d, set() {} } } }, console };
  c.window.window = c.window; vm.createContext(c); vm.runInContext(rd('v4/import-view.js'), c); return c.window.AK.importParse;
}
test('Furuno NavNet 3D / TZtouch _wpt.csv: θέση DD-MM.mmmmN, όνομα, σχόλιο, βάθος σε εκατοστά', () => {
  const P = imp();
  const t = '# exported\nWP,1,0\n1,1,1,34-41.1234N,033-02.4560E,KAVOS,rock 40m,1850,4050,1,3\n2,1,1,34-41.5000-N,033-03.0000-E,"WRECK",,0,0,2,1\n3,1,1,,,"EMPTY",,0,0,0,0\n';
  assert.equal(P.isFuruno(t), true);
  const r = P.furuno(t);
  assert.equal(r.wp.length, 2);
  assert.equal(r.wp[0].name, 'KAVOS'); assert.equal(r.wp[0].notes, 'rock 40m');
  assert.ok(Math.abs(r.wp[0].lat - (34 + 41.1234 / 60)) < 1e-9); assert.ok(Math.abs(r.wp[0].lon - (33 + 2.456 / 60)) < 1e-9);
  assert.equal(r.wp[0].depth, 40.5); assert.equal(r.wp[1].depth, null); assert.equal(r.wp[1].name, 'WRECK');
});
test('Furuno: νότιο/δυτικό ημισφαίριο αρνητικά· _rte.csv δίνει σαφές μήνυμα· απλό CSV δεν περνά για Furuno', () => {
  const P = imp();
  const r = P.furuno('WP,1,0\n1,1,1,33-51.0000S,151-12.0000E,SYD,,0,1200,0,0\n2,1,1,40-30.0000N,073-45.0000W,NY,,0,0,0,0\n');
  assert.ok(r.wp[0].lat < 0 && r.wp[0].lon > 0); assert.ok(r.wp[1].lat > 0 && r.wp[1].lon < 0); assert.equal(r.wp[0].depth, 12);
  assert.throws(() => P.furuno('RT,1,0\n1,1,ROUTE1,1,2,3\n'), /furuno-rte/);
  assert.equal(P.isFuruno('lat,lon,name\n34.7,33.0,A\n'), false);
});
test('Furuno παλιά GP (NMEA $PFEC,GPwpl): ddmm.mm', () => {
  const P = imp();
  const t = '$PFEC,GPwpl,3441.200,N,03302.400,E,PORT,1,@qMARINA,A,,,,*2C\n';
  assert.equal(P.isFuruno(t), true);
  const r = P.furuno(t); assert.equal(r.wp.length, 1); assert.equal(r.wp[0].name, 'PORT'); assert.equal(r.wp[0].notes, 'MARINA');
  assert.ok(Math.abs(r.wp[0].lat - (34 + 41.2 / 60)) < 1e-9); assert.ok(Math.abs(r.wp[0].lon - (33 + 2.4 / 60)) < 1e-9);
});
test('Εισαγωγή: η Furuno αναφέρεται στη λίστα, .tzd στις κλειστές μορφές με οδηγία GPX', () => {
  const s = rd('v4/import-view.js');
  assert.match(s, /Garmin, Furuno, Lowrance/); assert.match(s, /kmz\|usr\|adm\|fsh\|gdb\|tzd\|tzx/); assert.match(s, /Files › Export File Format › GPX/);
});
test('Φόρμα εξοπλισμού: χωρίς αυτόματο focus σε νέο κομμάτι· τα στοιχεία της βιβλιοθήκης σβήνουν όταν αλλάζει/σβήνεται το μοντέλο', () => {
  const s = rd('v4/tackle-view.js');
  assert.doesNotMatch(s, /New item'\),body:f,focus:/);
  assert.match(s, /function unAuto\(\)/); assert.match(s, /auto\.push\(\[x,x\.value\]\)/);
  assert.match(s, /if\(!nm\.value\.trim\(\)&&auto\.length\)\{ unAuto\(\)/);
});
test('Ημερολόγιο: το «Διάστημα» μέσα σε κουτί σαν την αναζήτηση· χάρτης: «Εδώ ›» αντί για «⋯», μπάρα με όνομα τόπου', () => {
  assert.match(rd('v4/log-view.js'), /h\('label',\{class:'rngrow'\}/);
  assert.match(rd('v4/refine.css'), /\.rngrow\{[^}]*box-shadow:inset 0 0 0 1px var\(--line-strong\)/);
  const m = rd('v4/map-view.js');
  assert.doesNotMatch(m, /text:'⋯',onclick/); assert.match(m, /function crossLabel\(\)/); assert.doesNotMatch(m, /function mcPlace\(\)/); /* m-crossbar (Dinos 17/12, δηλωμένη αλλαγή): η μπάρα δεν γράφει πια το όνομα του τόπου της Πρόγνωσης (τον σταυρό: m-crossbar.test.mjs) */
  /* map-pin (Dinos 2/12/2026): η ετικέτα «Εδώ ›» αφαιρέθηκε· το σημείο ανοίγει με παρατεταμένο πάτημα και σημάδι που σέρνεται */
  assert.doesNotMatch(m, /class:'crossb'/); assert.match(m, /draggable:true/); assert.match(m, /function pinRender\(/); assert.match(m, /noName:true/);
});
