#!/usr/bin/env node
/* Alkyon · αντιγράφει τα αρχεία της εφαρμογής σε έναν φάκελο για ανέβασμα.
   node tools/build-web.mjs dist/web            → για το Cloudflare (alkyonfishing.com)
   node tools/build-web.mjs www --native        → για τις εφαρμογές Android και iOS (Capacitor)
   Η εφαρμογή δεν έχει βήμα «χτισίματος»: τα αρχεία πάνε όπως είναι. Εδώ απλώς αφήνουμε έξω ό,τι δεν είναι για τον browser
   (κώδικας server, SQL, εργαλεία, tests, workflows, το έργο Android). */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const OUT = path.resolve(ROOT, args.find(a => !a.startsWith('--')) || 'dist/web');
const NATIVE = args.includes('--native');

/* φάκελοι και αρχεία που δεν ανεβαίνουν */
/* packs (§13): από 1.14.131 (β, βήμα 2) μπαίνουν το packs.js και ΜΟΝΟ τα packs που διαβάζει η εφαρμογή.
   r-model (15/12/2026): η λίστα βγαίνει από το packs/index.json (όχι με το χέρι): ό,τι είναι ενσωματωμένο (embed) + όλα τα πακέτα περιοχής
   (country-*, laws2-*, region/*). Στο web τα μη ενσωματωμένα κατεβαίνουν όταν χρειαστούν· στις εφαρμογές είναι ήδη μέσα (≈1 MB συνολικά). */
const PIDX = JSON.parse(await fs.readFile(path.join(ROOT, 'packs', 'index.json'), 'utf8'));
const PACKS_LIVE = new Set(['index.json'].concat(Object.values(PIDX.packs).filter(p => p.embed || ['country', 'laws', 'region-pack'].includes(p.kind)).map(p => p.f)));
const SKIP_DIRS = new Set(['.git', '.github', 'github', 'node_modules', 'android', 'ios', 'dist', 'www', 'tests', 'tools',
  'garmin', 'dams_xlsx', 'cloudflare', 'native', '.wrangler', '.claude', '__pycache__']);
const SKIP_FILES = new Set(['package.json', 'package-lock.json', 'capacitor.config.json', 'wrangler.jsonc', '.gitignore',
  '.assetsignore', 'CLAUDE.md', 'README.md', 'push.yml']);
const SKIP_EXT = new Set(['.ts', '.sql', '.py', '.mjs', '.md', '.yml', '.yaml', '.xlsx', '.geojson']);

async function copyDir(src, dst) {
  let n = 0;
  await fs.mkdir(dst, { recursive: true });
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    /* social/: εικόνες και βίντεο για Instagram/Facebook/TikTok (τα παίρνει το Buffer από το alkyonfishing.com) — μόνο στην ιστοσελίδα, όχι μέσα στις εφαρμογές */
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !(NATIVE && src === ROOT && (e.name === 'social' || e.name === 'site'))) n += await copyDir(s, d); continue; }
    if (SKIP_FILES.has(e.name) || SKIP_EXT.has(path.extname(e.name))) continue;
    if (s.startsWith(path.join(ROOT, 'packs') + path.sep) && !PACKS_LIVE.has(path.relative(path.join(ROOT, 'packs'), s).split(path.sep).join('/'))) continue;
    await fs.copyFile(s, d); n++;
  }
  return n;
}

if (OUT === ROOT || !OUT.startsWith(ROOT + path.sep)) { console.error('Λάθος φάκελος εξόδου: ' + OUT); process.exit(1); }
await fs.rm(OUT, { recursive: true, force: true });
let n = await copyDir(ROOT, OUT);

/* Αρχική σελίδα: στην ιστοσελίδα το index.html είναι το website (νέοι επισκέπτες) + είσοδος στην εφαρμογή (launch.js).
   Στις εφαρμογές Android/iOS το index.html είναι ο απλός launcher (launcher.html), όπως πριν: δεν δείχνουν ποτέ το website. */
if (NATIVE) await fs.copyFile(path.join(ROOT, 'launcher.html'), path.join(OUT, 'index.html'));
await fs.rm(path.join(OUT, 'launcher.html'), { force: true });

/* .well-known: για το Cloudflare μόνο (η εφαρμογή δεν το χρειάζεται μέσα της) */
if (!NATIVE) {
  const wk = path.join(ROOT, 'cloudflare', 'well-known');
  try { n += await copyDir(wk, path.join(OUT, '.well-known')); } catch (e) { /* δεν υπάρχει ακόμα */ }
  await fs.copyFile(path.join(ROOT, 'cloudflare', '_headers'), path.join(OUT, '_headers')); n++;
  /* 1.13.0: Universal Links του iOS. Χρειάζεται το Team ID της Apple (GitHub › Settings › Variables › APPLE_TEAM_ID). */
  const team = (process.env.APPLE_TEAM_ID || '').trim();
  if (/^[A-Z0-9]{10}$/.test(team)) {
    const appID = team + '.com.alkyonfishing.app';
    await fs.mkdir(path.join(OUT, '.well-known'), { recursive: true });
    await fs.writeFile(path.join(OUT, '.well-known', 'apple-app-site-association'), JSON.stringify({
      applinks: { details: [{ appIDs: [appID], components: [{ '/': '/*' }] }] },
      webcredentials: { apps: [appID] }
    }, null, 2) + '\n'); n++;
    console.log('apple-app-site-association: ' + appID);
  } else if (team) console.warn('APPLE_TEAM_ID δεν είναι 10 χαρακτήρες A–Z/0–9: ' + team);
}

/* Android: το capacitor.js (γέφυρα προς τα πρόσθετα) και το native.js μπαίνουν αμέσως μετά το migrate.js,
   πριν από κάθε άλλο αρχείο, μόνο στο αντίγραφο της εφαρμογής. Η ιστοσελίδα δεν τα φορτώνει ποτέ. */
if (NATIVE) {
  await fs.copyFile(path.join(ROOT, 'node_modules/@capacitor/core/dist/capacitor.js'), path.join(OUT, 'capacitor.js')); n++;
  for (const [file, pre] of [['index.html', ''], ['v4/index.html', '../']]) {
    const f = path.join(OUT, file);
    let html = await fs.readFile(f, 'utf8');
    const tag = `<script src="${pre}migrate.js"></script>`;
    if (!html.includes(tag)) { console.error(`Δεν βρέθηκε το ${tag} στο ${file}`); process.exit(1); }
    html = html.replace(tag, `${tag}\n<script src="${pre}capacitor.js"></script>\n<script src="${pre}native.js"></script>`);
    /* ο server του Capacitor δίνει το index.html της ρίζας για το «v4/» (διαδρομή χωρίς τελεία) → ατέρμονος κύκλος. Πάντα «v4/index.html». */
    if (file === 'index.html') {
      html = html.replace(/(['"])v4\/(?=['"#?+])/g, '$1v4/index.html');
      if (/['"]v4\/['"#?+]/.test(html)) { console.error('Έμεινε «v4/» χωρίς index.html στο index.html'); process.exit(1); }
    }
    await fs.writeFile(f, html);
  }
  /* Firebase: μόνο αν υπάρχει το google-services.json (το γράφει το android.yml από το secret GOOGLE_SERVICES_JSON) */
  let fcm = false; try { await fs.access(path.join(ROOT, 'android/app/google-services.json')); fcm = true; } catch (e) {}
  const nf = path.join(OUT, 'native.js'); let nj = await fs.readFile(nf, 'utf8');
  if (!nj.includes('var FCM_ON=false;')) { console.error('native.js: λείπει το «var FCM_ON=false;»'); process.exit(1); }
  await fs.writeFile(nf, nj.replace('var FCM_ON=false;', 'var FCM_ON=' + fcm + ';'));
  console.log('Firebase (ειδοποιήσεις push): ' + (fcm ? 'ναι' : 'όχι, λείπει το google-services.json'));
} else {
  await fs.rm(path.join(OUT, 'native.js'), { force: true }); n--;
}

/* σημάδι για τον κώδικα: σε ποια μορφή τρέχει (το native.js το ελέγχει ξανά από το Capacitor) */
await fs.writeFile(path.join(OUT, 'build-info.json'),
  JSON.stringify({ target: NATIVE ? 'native' : 'web', built: new Date().toISOString() }) + '\n');
console.log(`Alkyon: ${n} αρχεία → ${path.relative(ROOT, OUT)} (${NATIVE ? 'Android' : 'web'})`);
