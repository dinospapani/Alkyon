/* B5 (1.14.118): ανάγνωση ετικέτας εξοπλισμού (v4/tklabel.js, μόνο το κομμάτι κείμενο → στοιχεία· η ανάγνωση εικόνας γίνεται στο κινητό με Tesseract)
   και υπενθύμιση συντήρησης ανά ψάρια / ώρες εξόδων (v4/tackle-view.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
function ctx() {
  const c = { window: { AK: { h: () => ({}), T: a => a } }, console, document: {} }; c.window.window = c.window; vm.createContext(c);
  vm.runInContext(rd('v4/tklabel.js'), c);
  for (const k of ['reel', 'line']) vm.runInContext(rd('tackle-lib-' + k + '.js').replace(/\bwindow\./g, 'window.'), c);
  return { L: c.window.AK.tkLabel, K: c.window.TACKLE_LIB_K };
}
test('ετικέτα μουλινέ: μάρκα + μοντέλο από τη βιβλιοθήκη και χαρακτηριστικά', () => {
  const { L, K } = ctx();
  const o = L.parse('SHIMANO\nSTRADIC FM 4000XG\nGear Ratio 6.2:1  Max Drag 11 kg\n6+1 BB  Weight 255g', K.reel);
  assert.ok(o.name.startsWith('Shimano Stradic'), o.name);
  assert.ok(o.spec.includes('6.2:1') && o.spec.includes('drag 11 kg') && o.spec.includes('6+1 BB') && o.spec.includes('255 g'), o.spec);
});
test('ετικέτα νήματος: PE, lb, mm, μέτρα', () => {
  const { L, K } = ctx();
  const o = L.parse('YGK X-BRAID UPGRADE X8\nPE 1.5  30lb  0.205mm\n200m', K.line);
  assert.ok(/^YGK X-Braid/.test(o.name), o.name);
  assert.ok(o.spec.includes('PE 1.5') && o.spec.includes('30 lb') && o.spec.includes('0,205 mm'), o.spec);
});
test('χωρίς γνωστή μάρκα: κανένα μοντέλο (όχι μάντεμα), μόνο χαρακτηριστικά· τίποτα → κενά', () => {
  const { L, K } = ctx();
  const o = L.parse('MYSTERY REEL 5000\n5.2:1 drag 8kg', K.reel); assert.equal(o.name, ''); assert.ok(o.spec.includes('5.2:1') && o.spec.includes('drag 8 kg'));
  const z = L.parse('hello world', K.reel); assert.equal(z.name, ''); assert.equal(z.spec, '');
});
test('η φωτογραφία δεν ανεβαίνει: κανένα fetch/ανέβασμα στο tklabel.js, μόνο ο αναγνώστης από το CDN', () => {
  const s = rd('v4/tklabel.js'); assert.ok(!/fetch\(|XMLHttpRequest|\.rest\(|supabase/i.test(s));
  assert.ok(s.includes('tesseract.js@6.0.1'));
});
test('συντήρηση: δικό σου διάστημα (ψάρια / ώρες εξόδων) μετράει στις υπενθυμίσεις, αλλιώς οι προεπιλογές', () => {
  const s = rd('v4/tackle-view.js');
  assert.ok(s.includes("fz>=(mi.f||FISH_LIM.reel)||(mi.h&&hz>=mi.h)"), 'μουλινέ');
  assert.ok(s.includes("f2>=(mi2.f||FISH_LIM.leader)") && s.includes("f2>=(mi2.f||FISH_LIM.line)") && s.includes('(mi2.h&&h2>=mi2.h)'), 'νήμα/πετονιά');
  assert.ok(s.includes("o.mi={f:mf>0?mf:undefined,h:mh>0?mh:undefined}") && s.includes('delete o.mi'));
});
