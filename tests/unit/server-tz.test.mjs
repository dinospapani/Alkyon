/* 1.14.118 (worldwide, audit §2.2): οι ώρες του server (ησυχία, σύνοψη, πρωί/βράδυ, ώρες μέσα στα μηνύματα) στην ώρα του χρήστη.
   Η εφαρμογή στέλνει places[].tz· χωρίς αυτό, ώρα Κύπρου όπως πριν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tzValid, userTz, nowIn, dayKey, quietAt, sunEveAnywhere } from '../../safety-job.mjs';
import { ROOT } from './harness.mjs';

test('userTz: η ζώνη της εφαρμογής, αλλιώς Κύπρος (καμία αλλαγή για όσους δεν έχουν ενημερωθεί)', () => {
  assert.equal(userTz({ places: [{ lang: 'en', tz: 'America/New_York' }] }), 'America/New_York');
  assert.equal(userTz([{ places: [{ id: 'a' }] }, { places: [{ tz: 'Australia/Sydney' }] }]), 'Australia/Sydney');
  assert.equal(userTz({ places: [] }), 'Asia/Nicosia');
  assert.equal(userTz(null), 'Asia/Nicosia');
  assert.equal(userTz({ places: [{ tz: 'Not/AZone' }] }), 'Asia/Nicosia');
  assert.equal(userTz({ places: [{ tz: 'x'.repeat(80) }] }), 'Asia/Nicosia');
  assert.equal(tzValid('Europe/London'), true); assert.equal(tzValid(5), false);
});

test('ώρες ησυχίας 23–07 στην ώρα του χρήστη: 05:00 UTC είναι ησυχία στο Μαϊάμι, όχι στην Κύπρο', () => {
  const t = Date.parse('2026-12-02T05:00:00Z');   /* Κύπρος 07:00, Μαϊάμι 00:00 */
  assert.equal(quietAt('Asia/Nicosia', t), false);
  assert.equal(quietAt('America/New_York', t), true);
  const t2 = Date.parse('2026-12-02T21:30:00Z');  /* Κύπρος 23:30, Μαϊάμι 16:30 */
  assert.equal(quietAt('Asia/Nicosia', t2), true);
  assert.equal(quietAt('America/New_York', t2), false);
});

test('dayKey/nowIn: η τοπική ημερομηνία του χρήστη (Σίδνεϊ είναι ήδη αύριο)', () => {
  const t = Date.parse('2026-12-02T20:00:00Z');
  assert.equal(dayKey(nowIn('Asia/Nicosia', t)), '2026-12-02');
  assert.equal(dayKey(nowIn('Australia/Sydney', t)), '2026-12-03');
  assert.equal(nowIn('Asia/Nicosia', t).getHours(), 22);
});

test('Κυριακή 20:xx κάπου στον κόσμο: μόνο από Κυριακή 06:00 ως Δευτέρα 09:00 UTC', () => {
  assert.equal(sunEveAnywhere(Date.parse('2026-12-06T18:00:00Z')), true);   /* Κυριακή 20:00 Κύπρου */
  assert.equal(sunEveAnywhere(Date.parse('2026-12-07T01:30:00Z')), true);   /* Κυριακή 20:30 Νέας Υόρκης */
  assert.equal(sunEveAnywhere(Date.parse('2026-12-06T05:00:00Z')), false);
  assert.equal(sunEveAnywhere(Date.parse('2026-12-07T10:00:00Z')), false);
  assert.equal(sunEveAnywhere(Date.parse('2026-12-05T20:00:00Z')), false);  /* Σάββατο */
});

test('κανένα σημείο ειδοποίησης χρήστη δεν μένει δεμένο στην ώρα Κύπρου· η εφαρμογή στέλνει τη ζώνη', () => {
  const s = fs.readFileSync(path.join(ROOT, 'safety-job.mjs'), 'utf8');
  const left = s.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => l.includes("'Asia/Nicosia'"));
  /* μένουν: η προεπιλογή TZ και η νυχτερινή ενημέρωση στατιστικών (εσωτερική, όχι ειδοποίηση) */
  assert.equal(left.length, 2, left.map(x => x[0]).join(','));
  assert.ok(left[0][1].startsWith("const TZ = 'Asia/Nicosia';"));
  assert.ok(/cur\.updated_at|const cyH = \+new Date/.test(left[1][1]));
  const a = fs.readFileSync(path.join(ROOT, 'v4/alerts-view.js'), 'utf8');
  assert.ok(a.includes('p.tz=Intl.DateTimeFormat().resolvedOptions().timeZone'));
});
