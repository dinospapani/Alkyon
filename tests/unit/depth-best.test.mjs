// dls-data Γ 1.14.222: η προειδοποίηση πορείας και η ασφαλής διαδρομή χρησιμοποιούν το συντηρητικό βάθος (safe), ποτέ το «καλύτερο» μόνο του.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const sh = fs.readFileSync(new URL('../../v4/shallows.js', import.meta.url), 'utf8');
const rt = fs.readFileSync(new URL('../../route.js', import.meta.url), 'utf8');
const db = fs.readFileSync(new URL('../../v4/depthbest.js', import.meta.url), 'utf8');
test('hazard: rawDepth διαβάζει g.safe', () => { assert.match(sh, /return \(g\.safe\|\|g\.data\)\[y\*g\.w\+x\]/); });
test('route: ασφαλής διαδρομή με g2.safe και χωρίς αλλαγή ανάλυσης', () => { assert.match(rt, /DB\.improve\(bb,g,true\)/); assert.match(rt, /data:g2\.safe/); });
test('depthbest: ρηχότερο στη διαφωνία > 2 m σε νερό < 10 m', () => { assert.match(db, /safe\[k\]=\(\(v<10\|\|e<10\)&&Math\.abs\(v-e\)>2\)\?Math\.min\(v,e\):v;/); });
test('depthbest: όχι στα Καλύτερα σημεία / Δομή βυθού', () => {
  for (const f of ['bestspot.js', 'seabed.js']) assert.doesNotMatch(fs.readFileSync(new URL('../../v4/' + f, import.meta.url), 'utf8'), /depthBest/);
});
