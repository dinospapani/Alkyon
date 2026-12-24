// Μ10.01 (Dinos 15/12 14:45): το όριο «Καλή» = 56 και στο πλακίδιο Wear OS και στα widgets του Apple Watch (ήταν 70).
// Τρέχει σε κάθε push (node --test). ΔΕΝ μεταγλωττίζει Kotlin / Swift: ελέγχει το κείμενο του κώδικα.
// Συμπεριφορά (Swift): watch/tests/main.swift, μόνο στο workflow «Alkyon watches». Το Garmin δεν είναι στο repo (Μ10.02).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const walk = d => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
// σχόλια έξω, οι γραμμές μένουν στη θέση τους· το «//» μέσα σε κείμενο (π.χ. "https://…") δεν κόβεται
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, '')).split('\n').map(l => l.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
const SRC = ['android/wear/src/main/java', 'ios/App/AlkyonShared', 'ios/App/AlkyonWatch', 'ios/App/AlkyonWatchWidgets']
  .flatMap(walk).filter(f => /\.(kt|swift)$/.test(f));
const TILE = 'android/wear/src/main/java/com/alkyonfishing/app/wear/Surfaces.kt', SHARED = 'ios/App/AlkyonShared/Shared.swift';

// οι 4 συναρτήσεις χρώματος του Δείκτη: [αρχείο, έκφραση που πιάνει τα δύο όρια]
const FN = [
  [TILE, /fun\s+col\(s:\s*Int\?\):\s*Int\s*=\s*when\s*\{[^}]*?s\s*>=\s*(\d+)\s*->[^}]*?s\s*>=\s*(\d+)\s*->/],
  ['android/wear/src/main/java/com/alkyonfishing/app/wear/ui/Draw.kt', /fun\s+scoreCol\(s:\s*Int\?\):\s*Color\s*=\s*when\s*\{[^}]*?s\s*>=\s*(\d+)\s*->[^}]*?s\s*>=\s*(\d+)\s*->/],
  [SHARED, /static\s+func\s+rgb\(_ s:\s*Int\?\)\s*->\s*UInt32\s*\{[^}]*\};?\s*return\s+s\s*>=\s*(\d+)\s*\?[^}]*?s\s*>=\s*(\d+)\s*\?/],
  ['ios/App/AlkyonWatch/Views.swift', /func\s+scoreCol\(_ s:\s*Int\?\)\s*->\s*Color\s*\{[^}]*\};?\s*return\s+s\s*>=\s*(\d+)\s*\?[^}]*?s\s*>=\s*(\d+)\s*\?/],
];

test('Μ10.01: πλακίδιο Wear, widget Apple Watch και οι δύο εφαρμογές ρολογιού έχουν τα ίδια όρια χρώματος 56 / 50', () => {
  for (const [f, re] of FN) {
    const m = strip(rd(f)).match(re);
    assert.ok(m, 'δεν βρέθηκε η συνάρτηση χρώματος στο ' + f);
    assert.deepEqual([+m[1], +m[2]], [56, 50], f);
  }
});

test('Μ10.01: καμία σύγκριση του Δείκτη με παλιό όριο (65–85) δεν μένει στον κώδικα των δύο ρολογιών', () => {
  assert.ok(SRC.length >= 15, 'αρχεία ρολογιών: ' + SRC.length);
  const V = '(?:s|sc|score\\w*)', N = '(?:65|70|75|80|85)';
  const RE = [new RegExp('\\b' + V + '\\s*(?:>=|>|<=|<|==)\\s*' + N + '\\b(?!\\.\\d)'), new RegExp('\\b' + N + '\\s*(?:<=|<|>=|>|==)\\s*' + V + '\\b'), new RegExp('\\b' + V + '\\s+in\\s+' + N + '\\b'), new RegExp('\\b' + N + '\\s*\\.\\.[.<]')];
  const bad = [];
  for (const f of SRC) strip(rd(f)).split('\n').forEach((l, i) => { if (RE.some(r => r.test(l))) bad.push(f + ':' + (i + 1)); });
  assert.deepEqual(bad, []);
});

test('Μ10.01: το πράσινο του πλακιδίου και του widget ορίζεται μόνο μέσα στις δύο συναρτήσεις', () => {
  const n = (f, re) => (strip(rd(f)).match(re) || []).length;
  assert.equal(n(TILE, /3DDC97/gi), 1, 'πλακίδιο: ένα μόνο σημείο με το πράσινο');
  assert.ok(n(TILE, /Surfaces\.col\(/g) >= 1, 'το πλακίδιο καλεί το Surfaces.col');
  assert.equal(n(SHARED, /3DDC97/gi), 1, 'widgets: ένα μόνο σημείο με το πράσινο');
  const W = walk('ios/App/AlkyonWatchWidgets').filter(f => f.endsWith('.swift'));
  assert.ok(W.some(f => /Score\.rgb\(/.test(strip(rd(f)))), 'τα widgets καλούν το Score.rgb');
  for (const f of W) assert.equal(n(f, /3DDC97/gi), 0, f + ': δικό του πράσινο');
});

test('Μ10.01: ο έλεγχος συμπεριφοράς του Swift υπάρχει στο watch/tests/main.swift', () => {
  const m = rd('watch/tests/main.swift');
  assert.match(m, /wGreen: UInt32 = 0x3DDC97, wYellow: UInt32 = 0xFFD23A, wOrange: UInt32 = 0xFF8A50, wRed: UInt32 = 0xFF5A4E/);
  assert.match(m, /Score\.rgb\(56\) == wGreen/); assert.match(m, /Score\.rgb\(55\) == wYellow && Score\.rgb\(50\) == wYellow/);
  assert.match(m, /Score\.rgb\(49\) == wOrange && Score\.rgb\(nil\) == wRed/);
});
