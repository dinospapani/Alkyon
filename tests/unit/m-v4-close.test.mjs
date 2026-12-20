// m-v4-close (Dinos 20/12 04:26, 3β): το /v4/ κλείνει για το κοινό. Σύνδεσμοι email → account.html, προσκλήσεις → σελίδα «Σύντομα»,
// διαγραφή λογαριασμού μόνο από την εφαρμογή ή email, η εφαρμογή στο κινητό δεν ζητά τίποτα από /v4/ εκτός από /v4/data/* και /v4/fonts/*.
import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const firstScript = html => html.split('<script>')[1].split('</script>')[0];

/* τρέχει το script της ρίζας index.html με ψεύτικο location/localStorage */
function root(search, hash, ls = {}) {
  let replaced = null, wrote = '';
  const keys = Object.keys(ls);
  const ctx = {
    location: { search, hash, replace: u => { replaced = u; } },
    navigator: { language: 'el-GR' },
    localStorage: { get length() { return keys.length; }, key: i => keys[i] },
    document: { documentElement: {}, write: s => { wrote += s; } },
    URLSearchParams, matchMedia: () => ({ matches: false }),
  };
  ctx.window = ctx;
  vm.runInNewContext(firstScript(rd('index.html')), ctx);
  return { replaced, app: /launch\.js/.test(wrote), site: ctx.AK_SITE };
}

test('σύνδεσμοι email: browser χωρίς Alkyon → account.html· με Alkyon ή Google → εφαρμογή όπως πριν', () => {
  assert.equal(root('', '#access_token=x&type=recovery').replaced, 'account.html#access_token=x&type=recovery');
  assert.equal(root('', '#access_token=x&type=signup').replaced, 'account.html#access_token=x&type=signup');
  assert.equal(root('', '#error=a&error_description=b').replaced, 'account.html#error=a&error_description=b');
  const D = { 'alkyon-v4-seen': '1' };
  for (const h of ['#access_token=x&type=recovery', '#access_token=x&type=signup', '#error=a&error_description=b']) {
    const r = root('', h, D); assert.equal(r.replaced, null, h); assert.equal(r.app, true, h);
  }
  const g = root('', '#access_token=AT&provider_token=x&refresh_token=RT&token_type=bearer');
  assert.equal(g.replaced, null); assert.equal(g.app, true);
  assert.match(rd('404.html'), /location\.replace\(root\+location\.hash\)/);
});

test('προσκλήσεις ?join=1 / ?inv=1 → σελίδα «Σύντομα» για νέους, εφαρμογή για όσους έχουν ήδη δεδομένα', () => {
  for (const q of ['?join=1', '?inv=1']) {
    const n = root(q, q === '?inv=1' ? '#community' : '');
    assert.equal(n.site, true, q); assert.equal(n.app, false, q);
    const o = root(q, '', { 'alkyon-log': '[]' });
    assert.equal(o.site, false, q); assert.equal(o.app, true, q);
  }
  /* οι συντομεύσεις και τα υπόλοιπα συνεχίζουν όπως πριν */
  assert.equal(root('?a=map', '').app, true);
  assert.equal(root('', '').site, true);
});

test('η πρόσκληση της Κοινότητας δείχνει τη ρίζα, και το launch.js κρατά το inv=1', () => {
  const cv = rd('v4/community-view.js');
  assert.match(cv, /\+'\/\?inv=1#community'/);
  assert.doesNotMatch(cv, /\/v4\/\?inv=1/);
  assert.match(rd('launch.js'), /q\.inv==='1'\) fq\+=/);
});

test('delete-account.html: μόνο εφαρμογή + email, χωρίς /v4/', () => {
  const d = rd('delete-account.html');
  assert.doesNotMatch(d, /\/v4\//);
  assert.match(d, /info@alkyonfishing\.com/);
});

test('account.html: νέος κωδικός στο Supabase Auth, ίδιο κλειδί με την εφαρμογή, κανένα /v4/ εκτός γραμματοσειρών', () => {
  const a = rd('account.html');
  const key = rd('v4/store.js').match(/KEY='([^']+)'/)[1];
  assert.ok(a.includes(key));
  assert.match(a, /\/auth\/v1\/user',\{method:'PUT'/);
  assert.match(a, /history\.replaceState/);
  assert.match(a, /v\.length<6/);
  for (const m of a.matchAll(/(?:url\(|src="|href=")v4\/[^'")\s]*/g)) assert.match(m[0], /v4\/fonts\//, m[0]); /* τα σχόλια δεν μετρούν */
  new Function(firstScript(a));
});

test('η εφαρμογή στο κινητό δεν ζητά σελίδες από https://alkyonfishing.com/v4/ (μόνο /v4/data/ και /v4/fonts/)', () => {
  const bad = [];
  const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(data|fonts|vendor)$/.test(e.name)) walk(f); continue; }
    if (!/\.(js|html)$/.test(e.name)) continue;
    for (const m of rd(f).replace(/<link rel="canonical"[^>]*>/g, '').matchAll(/alkyonfishing\.com\/v4\/([^'"`\s)]*)/g)) if (!/^(data|fonts)\//.test(m[1])) bad.push(f + ': ' + m[0]);
  } };
  walk('v4'); for (const f of ['native.js', 'launcher.html', 'launch.js']) if (fs.existsSync(path.join(ROOT, f))) {
    for (const m of rd(f).matchAll(/alkyonfishing\.com\/v4\/([^'"`\s)]*)/g)) if (!/^(data|fonts)\//.test(m[1])) bad.push(f + ': ' + m[0]);
  }
  assert.deepEqual(bad, []);
});
