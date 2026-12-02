/* B8 (1.14.118, ΠΡΟΣΧΕΔΙΟ): κοινό κουτί τεχνητών με φίλους. Τα όρια ασφαλείας ελέγχονται στο tests/sql/friend-box.test.sql· εδώ η εφαρμογή. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
test('πριν από το migration: η λίστα φίλων δουλεύει όπως πριν (ξανά χωρίς τη στήλη box) και δεν δείχνει κουτί', () => {
  const s = rd('v4/friends-view.js');
  assert.ok(s.includes("sel('owner,viewer,owner_name,viewer_name,share,box').then(function(rows){ boxOk=true; return rows; },function(){ boxOk=false; return sel('owner,viewer,owner_name,viewer_name,share'); })"));
  assert.ok(s.includes('boxOk?boxSw(f):null') && s.includes('boxOk&&f.theyBox?'));
});
test('ο διακόπτης αλλάζει μόνο τη δική μου γραμμή (owner = εγώ) και μόνο το box', () => {
  const s = rd('v4/friends-view.js'); assert.ok(s.includes("C().rest('friends?owner=eq.'+me()+'&viewer=eq.'+f.uid,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({box:v})})"));
});
test('η συνάρτηση της βάσης δίνει μόνο τα πεδία της λίστας', () => {
  const q = rd('sql/2026-12-02-friend-box.sql'); const fn = q.slice(q.indexOf('json_build_object('), q.indexOf('order by'));
  const keys = [...fn.matchAll(/'([a-zA-Z0-9]+)',\s*(?:left|case|\(select)/g)].map(m => m[1]).sort();
  assert.deepEqual(keys, ['back', 'belly', 'brand', 'cl', 'cl2', 'cloth', 'color', 'foil', 'glow', 'kind', 'len', 'name', 'sizeEgi', 'w'].sort());
  assert.ok(q.includes("r.kind = 'tackle'") && q.includes("r.data ->> 'type' = 'lure'") && q.includes('f.box'));
});
