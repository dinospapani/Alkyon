// rod-key 1.14.213 (Dinos 8/12 22:55, Κ6.4 επιλογή Α): κουμπί Bluetooth / ένταση = ψάρι σε έξοδο
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
test('web: κλειστό από προεπιλογή, μόνο σε έξοδο, ίδια καταγραφή με το 🐟, αναίρεση', () => {
  const s = R('v4/rodkey.js');
  assert.match(s, /function on\(\)\{ return ls\.get\(KEY,false\)===true; \}/);
  assert.match(s, /if\(!on\(\)\|\|!tripOn\(\)\|\|!B\.quickRec\) return;/);
  assert.match(s, /B\.quickRec\(miss,null,null,true\)/);
  assert.match(s, /S\.remove\('bites',id\)/);
  assert.match(R('v4/index.html'), /<script src="rodkey\.js"><\/script>/);
  assert.match(R('v4/sw.js'), /'rodkey\.js'/);
  assert.match(R('v4/profile-view.js'), /B\.rodKey\?row\('rodkey'/);
});
test('native: Android dispatchKeyEvent μόνο όταν ενεργό· iOS ένταση με επαναφορά· AKN.rodkey', () => {
  const m = R('android/app/src/main/java/com/alkyonfishing/app/MainActivity.java');
  assert.match(m, /registerPlugin\(AlkKeyPlugin\.class\)/); assert.match(m, /if \(AlkKeyPlugin\.enabled\) \{/);
  assert.match(R('android/app/src/main/java/com/alkyonfishing/app/AlkKeyPlugin.java'), /@CapacitorPlugin\(name = "AlkKey"\)/);
  const sd = R('ios/App/App/SceneDelegate.swift');
  assert.match(sd, /registerPluginInstance\(AlkKeyPlugin\(\)\)/); assert.match(sd, /observe\(\\\.outputVolume/); assert.match(sd, /jsName = "AlkKey"/);
  assert.match(R('native.js'), /rodkey:reg\('AlkKey'\)/);
});
test('ΕΛ/EN «Τι νέο»', () => { const hp = R('v4/help.js'), i = hp.indexOf("['1.14.213'"); assert.ok(i > 0); assert.match(hp.slice(i, i + 900), /Bluetooth camera remote/); });
