// 26/12/2026: το Play απέρριψε το 1.14.385 γιατί το αρχείο σημειώσεων είχε 500 χαρακτήρες και μία αλλαγή γραμμής. Ελέγχεται το ΑΡΧΕΙΟ, όχι μόνο το κείμενο.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { ROOT } from './harness.mjs';
test('αρχεία σημειώσεων Play: ως 500 χαρακτήρες το καθένα, για τις 10 τελευταίες εκδόσεις', () => {
  const V = [...fs.readFileSync(path.join(ROOT, 'v4/help.js'), 'utf8').matchAll(/^ \['(\d+\.\d+\.\d+)',\[/gm)].slice(0, 10).map(m => m[1]); assert.equal(V.length, 10);
  for (const v of V) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pn-')); execFileSync('node', [path.join(ROOT, 'tools/play-notes.mjs'), v, d], { stdio: 'pipe' });
    for (const f of ['whatsnew-el-GR', 'whatsnew-en-US']) { const s = fs.readFileSync(path.join(d, f), 'utf8'); assert.ok(s.length > 0 && s.length <= 500, v + ' ' + f + ' ' + s.length); } } });
