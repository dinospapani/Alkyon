// Alkyon · guard-core (r-overdue Β, 15/12/2026): καθαρή απόφαση του φύλακα του server, χωρίς δίκτυο (για tests).
// Γιατί: το watchdog του GitHub (watchdog.yml, «κάθε 30′») στην πράξη τρέχει 1–2 φορές τη μέρα, γιατί το GitHub καθυστερεί/παραλείπει
// τα προγραμματισμένα workflows. Ο έλεγχος ασφαλείας («Δεν γύρισα») τρέχει από το pg_cron κάθε 5′ στο quick-processor· αν σταματήσει,
// ο Dinos πρέπει να το μάθει σε λεπτά, όχι σε ώρες. Ο φύλακας τρέχει στο Cloudflare (cron κάθε 5′), ανεξάρτητα από Supabase και GitHub.
export const MAX_AGE_MIN = 15;     // ο έλεγχος ασφαλείας τρέχει κάθε 5′ → 15′ χωρίς heartbeat = 3 χαμένες εκτελέσεις
export const SAFE_FAILS = 2;       // 2 συνεχόμενες αποτυχίες (10′)
export const REPEAT_MS = 6 * 3600000;

/* hb = heartbeat.json ή null (δεν διαβάστηκε) · st = guard.json (κατάσταση) · watch = {status, json} ή null (δεν απάντησε)
   Επιστρέφει {msgs:[{key, text, subject}], st, age} */
export function decide({ hb, st = {}, watch, now = Date.now(), read = true }) {
  const msgs = [], next = { ...st, checked: now };
  const at = hb && hb.at ? Date.parse(hb.at) : 0, age = at ? Math.round((now - at) / 60000) : null;
  const alarm = (key, bad, subject, text, okText) => {
    const s = st[key] || {};
    if (bad) { if (!s.down || now - (s.alerted || 0) > REPEAT_MS) { msgs.push({ key, subject, text }); next[key] = { down: true, alerted: now, since: s.down ? s.since : now }; } }
    else if (s.down) { msgs.push({ key, subject: '✅ Alkyon: ' + okText, text: okText + ' (εκτός για ' + Math.max(1, Math.round((now - (s.since || now)) / 60000)) + ' λεπτά)' }); next[key] = { down: false }; }
  };
  /* 1) ο server/έλεγχος ασφαλείας δεν τρέχει (ή το heartbeat δεν διαβάζεται καθόλου = πρόβλημα της βάσης/αποθήκης) */
  const stale = !read || !hb || !at || age > MAX_AGE_MIN;
  alarm('server', stale, '⚠ Alkyon: ο έλεγχος ασφαλείας ΔΕΝ τρέχει',
    `⚠ Alkyon: ο έλεγχος ασφαλείας («Δεν γύρισα», SOS) δεν έχει τρέξει ${age != null ? 'εδώ και ' + age + ' λεπτά' : '(το heartbeat δεν διαβάζεται)'}. Οι επαφές ΔΕΝ ειδοποιούνται αν κάποιος δεν γυρίσει. Έλεγξε Supabase › Edge Functions › quick-processor και το pg_cron.`,
    'ο έλεγχος ασφαλείας τρέχει ξανά');
  /* 2) τρέχει, αλλά ο έλεγχος ασφαλείας αποτυγχάνει */
  const sf = hb ? (+hb.safeFails || 0) : 0;
  if (!stale) alarm('safe', sf >= SAFE_FAILS, '⚠ Alkyon: ο έλεγχος ασφαλείας αποτυγχάνει',
    `⚠ Alkyon: ο έλεγχος ασφαλείας απέτυχε ${sf} συνεχόμενες φορές.${hb && hb.safeLast ? '\n• ' + String(hb.safeLast).slice(0, 300) : ''}`,
    'ο έλεγχος ασφαλείας πετυχαίνει ξανά');
  /* 3) η function «watch» των ρολογιών */
  if (watch !== undefined) {
    const alive = !!(watch && watch.json && watch.json.watch === 1);
    alarm('watch', !alive, '⚠ Alkyon: τα ρολόγια δεν παίρνουν δεδομένα',
      `⚠ Alkyon watch: η function των ρολογιών δεν απαντά${watch && watch.status ? ' (HTTP ' + watch.status + ')' : ''}.`, 'η function των ρολογιών απαντά ξανά');
  }
  return { msgs, st: next, age };
}
