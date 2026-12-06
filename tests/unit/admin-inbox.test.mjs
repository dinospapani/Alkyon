/* admin-inbox (5/12/2026, 1.14.135): Profile › Admin › User messages. Όλες οι συζητήσεις (και χωρίς απάντηση), αδιάβαστες πρώτες,
   σταθερή σειρά φόρτωσης (δικό τους κουτί), ξαναμέτρημα όταν κλείσει. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P = SRC('v4/profile-view.js');
function convsOf() { const a = P.indexOf('function convsOf(a){'), b = P.indexOf('B.inboxConvsOf=convsOf;'); return new Function(P.slice(a, b) + ';return convsOf;')(); }

test('admin-inbox: a new user message with no admin reply is listed (was hidden), unread first, then newest', () => {
  const c = convsOf()([
    { user_id: 'u1', from_admin: true, body: 'reply', created_at: '2026-12-05T20:00:00Z' },
    { user_id: 'u1', from_admin: false, name: 'Nikos', body: 'old', created_at: '2026-12-04T20:00:00Z', read_at: '2026-12-04T21:00:00Z' },
    { user_id: 'u2', from_admin: false, name: 'Maria', body: 'hello?', created_at: '2026-12-05T19:00:00Z' },
    { user_id: 'u3', from_admin: false, name: 'Petros', body: 'read', created_at: '2026-12-05T18:00:00Z', read_at: '2026-12-05T18:30:00Z' },
  ]);
  assert.deepEqual(c.map(x => [x.uid, x.unread, x.admin, x.name]), [['u2', 1, false, 'Maria'], ['u1', 0, true, 'Nikos'], ['u3', 0, false, 'Petros']]);
});
test('admin-inbox: conversations in their own box; feedback never wipes them; refresh on close', () => {
  assert.doesNotMatch(P, /var conv=order\.filter\(function\(c\)\{ return c\.admin; \}\)/);
  assert.match(P, /function inboxSheet\(\)\{ var convBox=h\('div',\{class:'mconvs'\}\), body=h\('div',\{\}/);
  assert.match(P, /body:h\('div',\{class:'bform fbin'\},convBox,body\),onclose:function\(\)\{ if\(root\) draw\(\); \}/);
  assert.match(P, /inboxConvs\(convBox\);/);
  assert.match(P, /onclose:function\(\)\{ inboxConvs\(box,onchange\); if\(onchange\) onchange\(\); \}/);
  assert.match(P, /if\(!m\.from_admin&&m\.name\) c\.name=c\.name\|\|m\.name;/);
  assert.match(P, /T\('χωρίς απάντηση','not answered'\)/);
});
test('admin-inbox: «What\'s new» 1.14.135 ΕΛ/EN', () => {
  const H = SRC('v4/help.js');
  assert.match(H, /\['1\.14\.135',\[T\('Διαχειριστής › Μηνύματα χρηστών: φαίνονται όλες οι συζητήσεις/); assert.match(H, /Admin › User messages: all conversations are shown/);
});
