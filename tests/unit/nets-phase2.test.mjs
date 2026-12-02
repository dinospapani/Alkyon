/* B4 (1.14.118): δίχτυα/παραγάδια/κλουβιά Φάση 2: μέγεθος εργαλείου, απόδοση ανά μέγεθος, σύγκριση συνθηκών με το καλάμι,
   και τα ψάρια των εργαλείων ΕΞΩ από τη μάθηση του καλαμιού. Τίποτα νέο δεν στέλνεται στα ανώνυμα (κείμενο συναίνεσης για έγκριση). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('μέγεθος: πεδίο στη φόρμα, αποθήκευση sz, απόδοση ανά 100 αγκίστρια / 100 m / κλουβί', () => {
  const s = rd('v4/gear-view.js');
  assert.ok(s.includes("ll:[T('Αγκίστρια','Hooks'),100") && s.includes("net:[T('Μήκος δικτυού (m)','Net length (m)'),100") && s.includes("trap:[T('Κλουβιά (κομμάτια)','Pots (pieces)'),1"));
  assert.ok(s.includes('if(zv>0&&zv<100000) x.sz=zv; else delete x.sz;') && s.includes('B.num(f.n/z*zt[1],1)'));
});
test('σύγκριση με το καλάμι: κανόνας ελάχιστων δειγμάτων και ο ίδιος ορισμός πίεσης με το forecast.js', () => {
  const s = rd('v4/gear-view.js');
  assert.ok(s.includes('if(gw.length<3||rb.length<10)'));
  assert.ok(s.includes("t==='fast'||t==='slow'?'f':t==='rise'?'r'") && rd('forecast.js').includes("function ptrendOf(d){return d<=-3?'fast':d<=-1?'slow':d>=1?'rise':'stable';}"));
  assert.ok(s.includes("return !b.deleted&&!b.gear&&!b.miss"), 'καλάμι = ψάρια χωρίς εργαλείο');
});
test('τα ψάρια των εργαλείων μένουν έξω από τη μάθηση του καλαμιού', () => {
  assert.ok(rd('v4/insights.js').includes("!b.deleted&&!b.gear"));
  assert.ok(/b\.miss\|\|b\.gear/.test(rd('v4/whycatch.js')));
});
test('δεν στέλνεται τίποτα νέο στα ανώνυμα από το B4', () => {
  const c = rd('v4/contrib.js'); assert.ok(!/\bsz\b|gvsrod|gearVsRod/.test(c));
});
