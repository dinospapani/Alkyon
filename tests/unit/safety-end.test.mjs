/* safety-end (6/12/2026, 1.14.158, Dinos 14:32 εύρημα 8: Telegram «Είσαι καλά;» χωρίς έξοδο, trip-mxbqnkr0 έμεινε active). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TR = SRC('v4/trip.js');
test('unsynced end is retried: tick after the end, online, return to the app, boot', () => {
  assert.match(TR, /function retryEnd\(\)\{ try\{ var s=load\(\); if\(s\.id&&!s\.active&&s\.synced===false&&!\(s\.noAlert&&!s\.sosAt\)\) pushTrip\(\); pendFlush\(\);/);
  assert.match(TR, /if\(!s\.active\)\{ clearInterval\(timer\); timer=null; retryEnd\(\); return; \}/);
  assert.match(TR, /window\.addEventListener\('online',function\(\)\{ if\(load\(\)\.active\) pushTrip\(\); else retryEnd\(\); \}\);/);
  assert.match(TR, /if\(!document\.hidden&&!load\(\)\.active\) setTimeout\(retryEnd,2000\);/);
});
test('new start: earlier trip of THIS device not confirmed as ended → closed silently on the server, only if still active', () => {
  assert.match(TR, /if\(d\.id&&d\.id!==nid&&\(d\.active\|\|d\.synced!==true\)&&!\(d\.noAlert&&!d\.sosAt\)\) pendAdd\(d\.id\);/);
  assert.match(TR, /'safety_trips\?id=eq\.'\+encodeURIComponent\(id\)\+'&status=eq\.active',\{method:'PATCH'/);
  assert.match(TR, /body:JSON\.stringify\(\{status:'done',done_sent:true\}\)/);
  assert.match(TR, /\n  setTimeout\(pendFlush,8000\);/);
});
test('What’s new 1.14.158 + version', () => {
  assert.match(SRC('v4/help.js'), /\['1\.14\.158',\[T\('Ασφάλεια: αν το «Τέλος εξόδου» δεν φτάσει στον server/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});
