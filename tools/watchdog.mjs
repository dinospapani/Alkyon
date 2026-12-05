// Alkyon 1.9.50 · watchdog: τρέχει στο GitHub Actions κάθε 30 λεπτά. Αν ο server (quick-processor) δεν έχει γράψει heartbeat
// για πάνω από 30 λεπτά, στέλνει μήνυμα Telegram στους διαχειριστές (το πολύ μία φορά ανά 6 ώρες) και ένα όταν ξαναρχίσει.
// small-1203 (5/12/2026): και όταν ο έλεγχος ασφαλείας απέτυχε 3 συνεχόμενες φορές (heartbeat.safeFails, ο server τρέχει αλλά π.χ. δεν
// διαβάζει τη βάση ή δεν στέλνει Telegram), και όταν η function «watch» δεν απαντά (?health=1). Ίδιος κανόνας: μία φορά ανά 6 ώρες, «ξανά εντάξει».
// Χρειάζεται τα secrets SUPABASE_SERVICE_KEY και TELEGRAM_BOT_TOKEN (τα ίδια με το «Alkyon safety»).
import { pathToFileURL } from 'node:url';

const H6 = 6 * 3600000;
/* καθαρή απόφαση (για τα tests): τι μηνύματα φεύγουν και τι γράφεται στο watchdog.json.
   hb = heartbeat.json ή null · wd = watchdog.json · watch = {status, json} της ?health=1 ή null αν δεν απάντησε */
export function decide({ hb, wd = {}, watch, now = Date.now() }) {
  const msgs = [], next = { ...wd };
  const at = hb && hb.at ? Date.parse(hb.at) : 0, age = Math.round((now - at) / 60000);
  const alarm = (key, bad, text, okText) => {
    const st = wd[key] || {};
    if (bad) { if (!st.down || now - (st.alerted || 0) > H6) { msgs.push(text); next[key] = { down: true, alerted: now }; } }
    else if (st.down) { msgs.push(okText); next[key] = { down: false, alerted: 0 }; }
  };
  /* 1) ο server δεν τρέχει (όπως πριν· τα παλιά πεδία down/alerted του watchdog.json μένουν για συμβατότητα) */
  if (hb) {
    const down = !at || age > 30;
    if (down) { if (!wd.down || now - (wd.alerted || 0) > H6) { msgs.push(`⚠ Alkyon server: δεν έχει τρέξει εδώ και ${at ? age + ' λεπτά' : 'άγνωστο χρόνο'}. Οι ειδοποιήσεις (ασφάλεια, πρόγνωση, καλαμάρια) δεν φεύγουν. Έλεγξε το Supabase › Edge Functions › quick-processor και το Cron.`); next.down = true; next.alerted = now; } }
    else if (wd.down) { msgs.push('✅ Alkyon server: τρέχει ξανά κανονικά.'); next.down = false; next.alerted = 0; }
    /* 2) ο server τρέχει, αλλά ο έλεγχος ασφαλείας αποτυγχάνει (μόνο όταν το heartbeat είναι φρέσκο: αλλιώς το καλύπτει το 1) */
    const sf = +hb.safeFails || 0;
    if (!down) alarm('safe', sf >= 3, `⚠ Alkyon ασφάλεια: ο έλεγχος ασφαλείας απέτυχε ${sf} συνεχόμενες φορές.${hb.safeLast ? '\n• ' + String(hb.safeLast).slice(0, 300) : ''}\nΟι ειδοποιήσεις επιστροφής/σιωπής/μπαταρίας ίσως δεν φεύγουν. Έλεγξε τα logs του quick-processor.`, '✅ Alkyon ασφάλεια: ο έλεγχος ασφαλείας τρέχει ξανά χωρίς σφάλμα.');
  }
  /* 3) η function «watch» (ρολόγια): απαντά με JSON {watch:1}; Αν δεν απαντά καθόλου ή δίνει σφάλμα χωρίς αυτό, είναι κάτω */
  if (watch !== undefined) {
    const alive = !!(watch && watch.json && watch.json.watch === 1);
    alarm('watch', !alive, `⚠ Alkyon watch: η function των ρολογιών δεν απαντά${watch && watch.status ? ' (HTTP ' + watch.status + ')' : ''}. Τα ρολόγια δεν παίρνουν πρόγνωση και δεν γράφουν ψάρια. Έλεγξε το Supabase › Edge Functions › watch.`, '✅ Alkyon watch: η function των ρολογιών απαντά ξανά.');
  }
  return { msgs, wd: next, age, hasHb: !!hb };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const URL_ = process.env.SUPABASE_URL || 'https://sgfohmqwdwtkhtrebnix.supabase.co';
  const KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
  if (!KEY || !TG) { console.log('Λείπουν τα SUPABASE_SERVICE_KEY / TELEGRAM_BOT_TOKEN.'); process.exit(1); }
  const H = { apikey: KEY, Authorization: 'Bearer ' + KEY };
  const obj = p => URL_ + '/storage/v1/object/backups/_system/' + p;
  const getJ = async p => { const r = await fetch(obj(p), { headers: H }); return r.ok ? r.json() : null; };
  const putJ = (p, o) => fetch(obj(p), { method: 'POST', headers: { ...H, 'Content-Type': 'application/json', 'x-upsert': 'true' }, body: JSON.stringify(o) });
  const rest = async p => { const r = await fetch(URL_ + '/rest/v1/' + p, { headers: H }); if (!r.ok) throw new Error('Supabase ' + r.status); return r.json(); };
  const admins = async () => {
    const a = await rest('app_admins?select=user_id'); if (!a.length) return [];
    const c = await rest(`safety_contacts?user_id=in.(${a.map(x => x.user_id).join(',')})&select=self_chat_id`);
    return c.map(x => Number(x.self_chat_id)).filter(x => x && !isNaN(x));
  };
  const send = async text => { for (const chat of await admins()) await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }) }); };
  const hb = await getJ('heartbeat.json'), wd = (await getJ('watchdog.json')) || {};
  let watch = null;
  try { const r = await fetch(URL_ + '/functions/v1/watch?health=1', { signal: AbortSignal.timeout(20000) }); watch = { status: r.status, json: await r.json().catch(() => null) }; } catch (e) { watch = null; }
  const d = decide({ hb, wd, watch });
  console.log('heartbeat:', hb ? hb.at : 'κανένα', '· πριν από', d.age, 'λεπτά · safeFails', hb ? (hb.safeFails || 0) : '-', '· watch', watch ? watch.status : 'χωρίς απάντηση');
  if (!hb) console.log('Δεν υπάρχει ακόμα heartbeat (ο server δεν έχει την 1.9.50): τίποτα για τον server.');
  for (const m of d.msgs) await send(m);
  if (JSON.stringify(d.wd) !== JSON.stringify(wd)) await putJ('watchdog.json', d.wd);
}
