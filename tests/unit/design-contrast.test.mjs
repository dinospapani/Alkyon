/* 26/11/2026 (Γ+) · Κλείδωμα σχεδίου: η αντίθεση των χρωμάτων κειμένου πάνω στις επιφάνειες δεν πέφτει κάτω από WCAG AA.
   Διαβάζει τις μεταβλητές από το v4/app.css (βάση) και το v4/refine.css (Γ+, υπερισχύει), για φωτεινό και σκοτεινό θέμα. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const app = fs.readFileSync(path.join(ROOT, 'v4/app.css'), 'utf8');
const ref = fs.readFileSync(path.join(ROOT, 'v4/refine.css'), 'utf8');

const vars = block => Object.fromEntries([...block.matchAll(/--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})/g)].map(m => [m[1], m[2]]));
const first = (src, re) => { const m = src.match(re); assert.ok(m, 'δεν βρέθηκε μπλοκ ' + re); return m[1]; };
const lightBase = vars(first(app, /:root\{([\s\S]*?)\n\}/));
const darkBase = vars(first(app, /:root\[data-theme=dark\]\{([\s\S]*?)\n\}/));
const lightRef = vars(first(ref, /:root\{([\s\S]*?)\n\}/));
const darkRef = vars(first(ref, /:root\[data-theme=dark\]\{([\s\S]*?)\n\}/));
const THEMES = { light: { ...lightBase, ...lightRef }, dark: { ...darkBase, ...darkRef } };

const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

for (const [name, t] of Object.entries(THEMES)) {
  test(`${name}: κείμενο (ink, ink-2, ink-3) ≥ 4,5:1 πάνω σε σελίδα, κάρτα και ανυψωμένη επιφάνεια`, () => {
    for (const fg of ['ink', 'ink-2', 'ink-3']) for (const bg of ['bg', 'surface', 'surface-2']) {
      const r = ratio(t[fg], t[bg]);
      assert.ok(r >= 4.5, `${name} ${fg} ${t[fg]} πάνω σε ${bg} ${t[bg]} = ${r.toFixed(2)}`);
    }
  });
  test(`${name}: ενεργή καρτέλα (ink πάνω σε surface-3) ≥ 4,5:1 και κείμενο πάνω στο πορτοκαλί ≥ 4,5:1`, () => {
    assert.ok(t['surface-3'], 'λείπει η --surface-3');
    assert.ok(ratio(t.ink, t['surface-3']) >= 4.5, `${name} ink/surface-3 ${ratio(t.ink, t['surface-3']).toFixed(2)}`);
    assert.ok(ratio(t['accent-ink'], t.accent) >= 4.5, `${name} accent-ink/accent ${ratio(t['accent-ink'], t.accent).toFixed(2)}`);
  });
}

for (const [name, t] of Object.entries(THEMES)) {
  test(`${name} (Γ+ βήμα 2): όριο στοιχείων που πατιούνται (line-strong) ≥ 3:1 και κόκκινο κείμενο (poor-ink) ≥ 4,5:1 πάνω σε σελίδα και κάρτα`, () => {
    for (const bg of ['bg', 'surface']) {
      assert.ok(ratio(t['line-strong'], t[bg]) >= 3, `${name} line-strong/${bg} ${ratio(t['line-strong'], t[bg]).toFixed(2)}`);
      assert.ok(ratio(t['poor-ink'], t[bg]) >= 4.5, `${name} poor-ink/${bg} ${ratio(t['poor-ink'], t[bg]).toFixed(2)}`);
    }
  });
}

for (const [name, t] of Object.entries(THEMES)) {
  test(`${name} (Γ+ 2β): κίτρινο σημάδι κατάστασης (fair-mark) και μπάρες καλή/μέτρια ≥ 3:1 πάνω στην κάρτα· κίτρινο κείμενο (fair-ink) ≥ 4,5:1`, () => {
    for (const fg of ['fair-mark', ...(name === 'light' ? ['bar-good', 'bar-fair'] : [])]) {
      assert.ok(ratio(t[fg], t.surface) >= 3, `${name} ${fg}/surface ${ratio(t[fg], t.surface).toFixed(2)}`);
    }
    assert.ok(ratio(t['fair-ink'], t.surface) >= 4.5, `${name} fair-ink/surface ${ratio(t['fair-ink'], t.surface).toFixed(2)}`);
  });
}

test('Γ+: κανένα μέγεθος γραμμάτων κάτω από 12 px στο refine.css', () => {
  const small = [...ref.matchAll(/font(?:-size)?:[^;}]*?\b(\d+(?:\.\d+)?)px/g)].map(m => +m[1]).filter(n => n < 12);
  assert.deepEqual(small, []);
});

test('Γ+: χωρίς θόλωμα (backdrop-filter) στο refine.css, για να μην επιβαρύνει τα κινητά', () => {
  assert.ok(!/backdrop-filter/.test(ref));
});

/* ===== 2/12/2026 · Γ+ βήμα 4: DESIGN LOCK =====
   Οι μεταβλητές του v4/refine.css (χρώματα, αποστάσεις, ακτίνες, ύψη, εικονίδια) είναι κλειδωμένες.
   Αν αλλάξει, προστεθεί ή φύγει μία μεταβλητή, το test χτυπά. Για αλλαγή σχεδίου: απόφαση Dinos,
   ενημέρωση της τιμής ΚΑΙ εδώ (LOCK) ΚΑΙ στο refine.css, και σημείωση στην αναφορά του branch.
   Οι έλεγχοι αντίθεσης πιο πάνω ισχύουν και μετά από κάθε τέτοια αλλαγή. */
const LOCK = {
  light: {
    'r-lg': '20px', 'r-md': '14px', 'r-sm': '10px',
    'sp-1': '4px', 'sp-2': '8px', 'sp-3': '12px', 'sp-4': '16px', 'sp-5': '20px', 'sp-6': '24px',
    'ctl-h': '44px', 'tab-h': '44px', 'ic-sm': '18px', 'ic-md': '22px',
    'surface-3': '#DCE7E5', 'ink-3': '#56707A', 'line': '#C9D8D6', 'line-strong': '#74898F', 'accent': '#B83B1A',
    'poor-ink': '#B23A26', 'fair-mark': '#B07A0E',
    'bar-good': '#2A9467', 'bar-fair': '#B07A0E', 'bar-past': '#D3DEDC', 'bar-bad': '#F3DEDB',
  },
  dark: {
    'bg': '#041219', 'surface': '#0D2A36', 'surface-2': '#143848', 'surface-3': '#1D4A5D',
    'ink': '#EAF3F4', 'ink-2': '#B6CCD4', 'ink-3': '#8DA8B2', 'line': '#2A5466', 'line-strong': '#55808F', 'accent': '#FF7A4D', /* 4/12 design-polish (Dinos «Συμφωνώ» 20:44) */
    'poor-ink': '#F07A6C', 'fair-mark': '#E9B949', 'good': '#3CCB8A', 'fair': '#E9B949', 'poor': '#E2625A',
    'bar-good': '#2E9C6E', 'bar-fair': '#B48E3C', 'bar-past': '#21404C', 'bar-bad': '#3A2A30',
  },
};
const allVars = block => Object.fromEntries([...block.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
const norm = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, /^#/.test(v) ? v.toUpperCase() : v]));
const darkSys = first(ref, /:root:not\(\[data-theme=light\]\)(?::not\(\[data-theme=sun\]\))?\{([\s\S]*?)\n\}\}/);

test('DESIGN LOCK: οι μεταβλητές του φωτεινού θέματος στο refine.css είναι οι κλειδωμένες', () => {
  assert.deepEqual(norm(allVars(first(ref, /:root\{([\s\S]*?)\n\}/))), norm(LOCK.light));
});
test('DESIGN LOCK: οι μεταβλητές του σκοτεινού θέματος (επιλογή στην εφαρμογή) είναι οι κλειδωμένες', () => {
  assert.deepEqual(norm(allVars(first(ref, /:root\[data-theme=dark\]\{([\s\S]*?)\n\}/))), norm(LOCK.dark));
});
test('DESIGN LOCK: το σκοτεινό του κινητού (prefers-color-scheme) είναι ίδιο με το σκοτεινό της εφαρμογής', () => {
  assert.deepEqual(norm(allVars(darkSys)), norm(LOCK.dark));
});
test('DESIGN LOCK: καμία μεταβλητή σχεδίου ορισμένη έξω από τα τρία κλειδωμένα μπλοκ του refine.css', () => {
  const rest = ref.replace(/:root\{[\s\S]*?\n\}/, '').replace(/@media \(prefers-color-scheme:dark\)\{ :root:not\(\[data-theme=light\]\)(?::not\(\[data-theme=sun\]\))?\{[\s\S]*?\n\}\}/, '').replace(/:root\[data-theme=dark\]\{[\s\S]*?\n\}/, '');
  const extra = [...rest.matchAll(/(?:^|[{;\s])(--[a-z0-9-]+)\s*:/g)].map(m => m[1]);
  assert.deepEqual(extra, [], 'νέα μεταβλητή έξω από το κλείδωμα: ' + extra.join(', '));
});
test('DESIGN LOCK: αφή ≥ 44 px και ακτίνες σε σειρά (sm < md < lg)', () => {
  const px = k => parseFloat(LOCK.light[k]);
  assert.ok(px('ctl-h') >= 44 && px('tab-h') >= 44);
  assert.ok(px('r-sm') < px('r-md') && px('r-md') < px('r-lg'));
});

test('design-polish (4/12/2026): το πορτοκαλί ως κείμενο ≥ 4,5:1 σε σελίδα, κάρτα, ανυψωμένη και επιλεγμένη επιφάνεια· το κείμενο πάνω του ≥ 4,5:1 (και τα δύο θέματα)', () => {
  for (const [name, t] of Object.entries(THEMES)) {
    for (const bg of ['bg', 'surface', 'surface-2'].concat(name === 'light' ? ['surface-3'] : [])) assert.ok(ratio(t.accent, t[bg]) >= 4.5, `${name} accent/${bg} ${ratio(t.accent, t[bg]).toFixed(2)}`);
  }
  assert.ok(ratio('#FFFFFF', THEMES.light.accent) >= 4.5);
});

test('design-polish: σημάδια «Έλεγχος» (λευκό σύμβολο) ≥ 3:1', () => {
  for (const c of ['#1F7A47', '#A65E0B', '#5F6B76', '#B42E2E']) assert.ok(ratio('#FFFFFF', c) >= 3, c + ' ' + ratio('#FFFFFF', c).toFixed(2));
});
