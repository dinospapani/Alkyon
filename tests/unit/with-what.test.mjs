// with-what 1.14.206 (Κ1.23, Dinos 8/12 15:42 «Β»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('bite-form: πλέγμα τεχνητών με καρτέλες, ίδια δεδομένα', () => {
  const b = R('v4/bite-form.js');
  assert.match(b, /wiOn=wiLures\.length>0&&prof!=='spear'/);
  assert.match(b, /class:'seg wiseg'/);
  assert.match(b, /KTECH=\{jig:'Jigging'/);
  assert.match(b, /rest=tkItems\.filter\(function\(x\)\{ return x\.type!=='set'&&!\(wiOn&&x\.type==='lure'\); \}\)/);
  // newcatch-a2a 1.14.246 (αλλαγή test, δηλωμένη): το πλέγμα τεχνητών μπαίνει στο φύλλο «Σε τι τσίμπησε;» (mv(wiGrid,pane)), όχι κατευθείαν στην καρτέλα
  // newcatch-a2b 1.14.247 (αλλαγή test, δηλωμένη): πριν από το πλέγμα μπαίνουν κουτιά/αναζήτηση, άρα το mv δεν είναι πια μόνο του μέσα στο if
  assert.match(b, /mv\(wiGrid,pane\); mv\(tkDet,pane\);/);
  // οι τεχνικές του χάρτη υπάρχουν στη λίστα TECH (αποθηκεύεται η ελληνική τιμή)
  for (const v of ['Jigging','Slow jigging','Tai Rubber','Καλαμαριέρα','Συρτή αφρού','Spinning','Spinning από στεριά']) assert.ok(b.includes("['" + v + "'"), v);
});
test('CSS, έκδοση και «Τι νέο» ΕΛ/EN', () => {
  // newcatch-a2b 1.14.247 (αλλαγή test, δηλωμένη): τα ίδια στυλ ισχύουν και μέσα στο φύλλο (.ncgsheet)
  assert.match(R('v4/log.css'), /:is\(\.bfww,\.ncgsheet\) \.wig\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  const hp = R('v4/help.js'), i = hp.indexOf("['1.14.206'"); assert.ok(i > 0);
  assert.match(hp.slice(i, i + 700), /Τεχνητό \| Δόλωμα/); assert.match(hp.slice(i, i + 700), /Lure \| Bait/);
});
