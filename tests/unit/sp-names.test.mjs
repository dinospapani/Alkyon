// m-sp-names (Dinos 17/12/2026 04:52): τα είδη του Οδηγού (CY100) στη λίστα ειδών, με τα δύο ονόματα όπου διαφέρουν
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
function load() {
  const w = { LANG: 'el' }, ctx = { window: w, localStorage: { getItem: () => null } }; vm.createContext(ctx);
  for (const f of ['species.js', 'cy100.js', 'knowledge.js', 'v4/spcanon.js']) vm.runInContext(R(f), ctx);
  return w;
}
test('το species.js είναι ενημερωμένο από το εργαλείο (tools/sp_names.mjs --check)', () => {
  execFileSync(process.execPath, [new URL('../../tools/sp_names.mjs', import.meta.url).pathname, '--check']);
});
test('κάθε λατινικό του CY100 έχει ελληνικό όνομα· πουθενά «Κύπρος»', () => {
  const w = load(), by = {}; w.SPECIES_DB.forEach(r => { const k = r[2].toLowerCase(); if (!by[k] || !by[k][0]) by[k] = r; });
  const miss = w.CY100.filter(c => !(by[c.l.toLowerCase()] || [])[0]).map(c => c.n); assert.equal(miss.length, 0, miss.join(', '));
  assert.ok(!w.SPECIES_DB.some(r => /Κύπρ/.test(r[0] || '')));
});
test('το όνομα που φαίνεται μένει πρώτο· τα κυπριακά ονόματα ως 2η γραφή', () => {
  const w = load(), by = l => w.SPECIES_DB.find(r => r[2] === l)[0];
  assert.equal(by('Diplodus sargus'), 'Σαργός / Σορκός'); assert.equal(by('Belone belone'), 'Ζαργάνα / Βελονίδα');
  assert.equal(by('Tetrapturus belone'), 'Αγριόψαρο / Ζαργάνα'); assert.equal(by('Spondyliosoma cantharus'), 'Σκαθάρι'); assert.equal(by('Diplodus vulgaris'), 'Χαρατζίδα');
});
test('spKey: «Ζαργάνα» μένει Belone· «Σορκός» = «Σαργός»· «Πέρκα» θάλασσα = Serranus scriba', () => {
  const w = load();
  assert.equal(w.spLatin('Ζαργάνα'), 'belone belone'); assert.equal(w.spLatin('Αγριόψαρο'), 'tetrapturus belone');
  assert.equal(w.spLatin('Σορκός'), 'diplodus sargus'); assert.equal(w.spLatin('Σαργός'), 'diplodus sargus'); assert.equal(w.spLatin('Πέρκα'), 'serranus scriba');
});
test('Ημερολόγιο: η αναζήτηση ταιριάζει και με το ίδιο είδος (spKey)· «Τι να βάλω;» μία επιλογή ανά όνομα', () => {
  assert.match(R('v4/log-view.js'), /qk&&b\.species&&\(window\.spKeyB\?window\.spKeyB\(b\):window\.spLatin\(b\.species\)\)===qk/);
  assert.match(R('v4/tackle-view.js'), /String\(n\)\.split\('\/'\)/); assert.match(R('v4/tackle-view.js'), /nm\(d\[0\]\)\.indexOf\(q\)>=0/);
});
