// node compact.js in.txt out.json
// line: kind|Name|spec words|L:mm,..  or W:g,..  or S:size,..   (kind SINKER → acc sinker)
const fs = require('fs');
const [inp, outp] = process.argv.slice(2);
let brand = '';
const out = [];
for (const ln of fs.readFileSync(inp, 'utf8').split('\n')) {
  const t = ln.trim();
  if (!t || t[0] === '#' || t.startsWith('@note')) continue;
  if (t.startsWith('@brand ')) { brand = t.slice(7).trim(); continue; }
  const [k, name, words, v = ''] = t.split('|');
  const acc = k === 'SINKER';
  const push = (nm, extra, w) => {
    const d = { model: brand + ' ' + nm, spec: [words].concat(extra).filter(Boolean).join(' · '), kind: acc ? 'sinker' : k };
    if (w && !acc) d.w = [w];
    out.push([acc ? 'acc' : 'lure', brand, nm, d]);
  };
  const [tag, list] = v.split(':');
  const vals = list ? list.split(',').map((s) => s.trim()).filter(Boolean) : [];
  if (!vals.length) push(name, [], null);
  else if (tag === 'L') vals.forEach((x) => push(name + ' ' + x + ' mm', [x + ' mm'], null));
  else if (tag === 'W') vals.forEach((x) => push(name + ' ' + x + ' g', [], +x));
  else vals.forEach((x) => push(name + ' ' + x, ['size ' + x], null));
}
fs.writeFileSync(outp, '[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n');
console.log(outp, out.length);
