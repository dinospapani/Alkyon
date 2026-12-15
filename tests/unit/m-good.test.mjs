// m-good 1.14.287 (Dinos 15/12 12:46): όρια «Καλή / Πολύ καλή / Μέτρια» και ειδοποιήσεων από εκατοστημόρια του νέου Δείκτη (p80 = 56, p90 = 59, p50 = 50).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadNew } from './score-load.mjs';

test('επίπεδα από το config: 59 Πολύ καλή · 56 Καλή · 50 Μέτρια · κάτω Χαμηλή', () => {
  const { AS } = loadNew();
  assert.equal(AS.level(59), 'vgood'); assert.equal(AS.level(58), 'good'); assert.equal(AS.level(56), 'good');
  assert.equal(AS.level(55), 'fair'); assert.equal(AS.level(50), 'fair'); assert.equal(AS.level(49), 'poor');
  assert.equal(AS.level(NaN), null);
  const L = AS.levels(); assert.equal(L.good, 56); assert.equal(L.vgood, 59); assert.equal(L.fair, 50);
});

test('όριο ειδοποιήσεων: παλιές τιμές (65–85) → ίδιο νόημα στη νέα κλίμακα· κενό → Καλή· νέες τιμές μένουν', () => {
  const { AS } = loadNew();
  assert.equal(AS.alertThr(undefined), 56); assert.equal(AS.alertThr(0), 56);
  assert.deepEqual([65, 70, 75, 80, 85].map(v => AS.alertThr(v)), [53, 56, 56, 59, 62]);
  for (const v of [50, 53, 56, 59, 62]) assert.equal(AS.alertThr(v), v);
  assert.equal(AS.alertThr(95), 62, 'πολύ μεγάλη παλιά τιμή → η πιο αυστηρή επιλογή, όχι «ποτέ»');
});

test('κανένα σκληρό 70/80 στα σημεία που δείχνουν επίπεδο ή στέλνουν ειδοποίηση', () => {
  const R = f => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
  assert.doesNotMatch(R('v4/forecast-view.js'), /sc>=70\?'good'|d\.best>=80\?|q\.score>=70\?/);
  assert.doesNotMatch(R('v4/bestspot.js'), /a\.score>=70\?/);
  assert.doesNotMatch(R('v4/opps.js'), /score<70\)|score>=80\?'hi'/);
  assert.doesNotMatch(R('v4/alerts-view.js'), /\[65,70,75,80,85\]|threshold:75/);
  assert.doesNotMatch(R('forecast.js'), /const thr=cfg\.threshold\|\|75,/);
  assert.match(R('forecast.js'), /AS\.alertThr\(cfg\.threshold\)/);
  assert.match(R('ios/App/AlkyonWatch/Views.swift'), /s >= 56 \?/);
  assert.match(R('android/wear/src/main/java/com/alkyonfishing/app/wear/ui/Draw.kt'), /s >= 56 ->/);
});
