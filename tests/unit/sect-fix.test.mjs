// sect-fix 1.14.268 (έλεγχος Τομής 11/12): P0 1–3 + σετ 19 — σταθερά σημεία του κώδικα.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './harness.mjs';
const A = fs.readFileSync(path.join(ROOT, 'v4/sectaim.js'), 'utf8'), S = fs.readFileSync(path.join(ROOT, 'v4/section.js'), 'utf8');
test('P0-1: κίνδυνος βράχου από τη δική σου γραμμή, όχι από την πρόταση ανά είδος', () => { assert.match(A, /var face=S\.brg, risk=rockRisk\(ctx,face\)/); assert.ok(!/face=best\?best\.b/.test(A)); });
test('P0-2: «Όχι ρίψη» → το γράφημα δεν δείχνει «Πέφτει»', () => { assert.match(A, /p\.line\.bad\|\|p\.unsafe\) return;/); });
test('P0-3: στεριά OSM ανάμεσα σε σένα και στην πτώση = «στεριά»· η πρόταση ξαναϋπολογίζεται όταν έρθει η ακτή', () => { assert.match(A, /osmBlock\(b,x\)/); assert.match(A, /\(S\.osm\?S\.osm\.length:-1\)/); });
test('19: χωρίς επιλογή όχι το πρώτο σετ της λίστας· όνομα σετ στην προειδοποίηση + «Άλλαξε σετ ›»', () => {
  assert.match(S, /lastShoreSet\(\)\|\|shoreLikeSet\(\)\|\|null; \}/); assert.match(S, /διάλεξε σετ/);
  assert.match(A, /T\('Το σετ ','Set '\)\+nm/); assert.match(A, /Άλλαξε σετ ›/); assert.match(A, /Διάλεξε σετ ›/);
});
