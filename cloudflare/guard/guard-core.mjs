// Alkyon · guard-core (r-overdue Β, 15/12/2026): καθαρή απόφαση του φύλακα του server, χωρίς δίκτυο (για tests).
// Γιατί: το watchdog του GitHub (watchdog.yml, «κάθε 30′») στην πράξη τρέχει 1–2 φορές τη μέρα, γιατί το GitHub καθυστερεί/παραλείπει
// τα προγραμματισμένα workflows. Ο έλεγχος ασφαλείας («Δεν γύρισα») τρέχει από το pg_cron κάθε 5′ στο quick-processor· αν σταματήσει,
// ο Dinos πρέπει να το μάθει σε λεπτά, όχι σε ώρες. Ο φύλακας τρέχει στο Cloudflare (cron κάθε 5′), ανεξάρτητα από Supabase και GitHub.
export const MAX_AGE_MIN = 15;     // ο έλεγχος ασφαλείας τρέχει κάθε 5′ → 15′ χωρίς heartbeat = 3 χαμένες εκτελέσεις
export const SAFE_FAILS = 2;       // 2 συνεχόμενες αποτυχίες (10′)
export const REPEAT_MS = 6 * 3600000;
export const VF_FAILS = 2;         // m-wave-alert (21/12/2026): πρόβλημα στη συλλογή πρόγνωσης/μετρήσεων μόνο μετά από 2 συνεχόμενους κύκλους (10′)
export const READ_FAILS = 2;       // guard-retry (16/12/2026): «δεν διαβάζεται» μόνο μετά από 2 συνεχόμενους κύκλους (κάθε κύκλος ήδη ξαναδοκιμάζει 3 φορές)

/* hb = heartbeat.json ή null (δεν διαβάστηκε) · st = guard.json (κατάσταση) · watch = {status, json} ή null (δεν απάντησε)
   Επιστρέφει {msgs:[{key, text, subject}], st, age} */
export function decide({ hb, st = {}, watch, now = Date.now(), read = true, vf }) {
  const msgs = [], next = { ...st, checked: now };
  const at = hb && hb.at ? Date.parse(hb.at) : 0, age = at ? Math.round((now - at) / 60000) : null;
  const alarm = (key, bad, subject, text, okText) => {
    const s = st[key] || {};
    if (bad) { if (!s.down || now - (s.alerted || 0) > REPEAT_MS) { msgs.push({ key, subject, text }); next[key] = { down: true, alerted: now, since: s.down ? s.since : now }; } }
    else if (s.down) { msgs.push({ key, subject: '✅ Alkyon: ' + okText, text: okText + ' (εκτός για ' + Math.max(1, Math.round((now - (s.since || now)) / 60000)) + ' λεπτά)' }); next[key] = { down: false }; }
  };
  /* guard-retry (16/12/2026): 16/12 21:20 ένα στιγμιαίο 429 του Supabase Storage έδωσε ψεύτικο «ΔΕΝ τρέχει», ενώ ο έλεγχος έτρεχε κανονικά.
     Τώρα: «δεν διαβάζεται» (429/5xx/δίκτυο, αφού ο Worker ξαναδοκίμασε) ≠ «παλιό heartbeat». Το πρώτο ειδοποιεί μόνο στον 2ο συνεχόμενο κύκλο·
     το δεύτερο ειδοποιεί αμέσως, όπως πριν. Όσο δεν διαβάζεται, η κατάσταση «server» δεν αλλάζει (ούτε συναγερμός ούτε «ξανά εντάξει»). */
  next.readFails = read ? 0 : (+st.readFails || 0) + 1;
  alarm('read', !read && next.readFails >= READ_FAILS, '⚠ Alkyon: ο φύλακας δεν μπορεί να διαβάσει το heartbeat',
    `⚠ Alkyon: ο φύλακας δεν μπορεί να διαβάσει το heartbeat του ελέγχου ασφαλείας εδώ και ${next.readFails} κύκλους (~${next.readFails * 5} λεπτά): το Supabase Storage δεν απαντά. Ο έλεγχος ασφαλείας μπορεί να τρέχει κανονικά. Έλεγξε Supabase › Storage και το status.supabase.com.`,
    'ο φύλακας διαβάζει ξανά το heartbeat');
  /* 1) ο server/έλεγχος ασφαλείας δεν τρέχει (το heartbeat διαβάστηκε και είναι παλιό ή λείπει) */
  const stale = read && (!hb || !at || age > MAX_AGE_MIN);
  if (read) alarm('server', stale, '⚠ Alkyon: ο έλεγχος ασφαλείας ΔΕΝ τρέχει',
    `⚠ Alkyon: ο έλεγχος ασφαλείας («Δεν γύρισα», SOS) δεν έχει τρέξει ${age != null ? 'εδώ και ' + age + ' λεπτά' : '(δεν υπάρχει heartbeat)'}. Οι επαφές ΔΕΝ ειδοποιούνται αν κάποιος δεν γυρίσει. Έλεγξε Supabase › Edge Functions › quick-processor και το pg_cron.`,
    'ο έλεγχος ασφαλείας τρέχει ξανά');
  /* 2) τρέχει, αλλά ο έλεγχος ασφαλείας αποτυγχάνει */
  const sf = hb ? (+hb.safeFails || 0) : 0;
  if (read && !stale) alarm('safe', sf >= SAFE_FAILS, '⚠ Alkyon: ο έλεγχος ασφαλείας αποτυγχάνει',
    `⚠ Alkyon: ο έλεγχος ασφαλείας απέτυχε ${sf} συνεχόμενες φορές.${hb && hb.safeLast ? '\n• ' + String(hb.safeLast).slice(0, 300) : ''}`,
    'ο έλεγχος ασφαλείας πετυχαίνει ξανά');
  /* 3) η function «watch» των ρολογιών */
  if (watch !== undefined) {
    const alive = !!(watch && watch.json && watch.json.watch === 1);
    alarm('watch', !alive, '⚠ Alkyon: τα ρολόγια δεν παίρνουν δεδομένα',
      `⚠ Alkyon watch: η function των ρολογιών δεν απαντά${watch && watch.status ? ' (HTTP ' + watch.status + ')' : ''}.`, 'η function των ρολογιών απαντά ξανά');
  }
  /* 4) m-wave-alert: η συλλογή επαλήθευσης (vf-collect: προγνώσεις, μετρήσεις, πλέγμα κύματος). vf = {status, json} ή null (δεν απάντησε)·
     undefined = δεν ελέγχθηκε. Τα όρια και οι λόγοι βγαίνουν από το vf-collect?health=1· εδώ μόνο «2 κύκλοι στη σειρά» και το μήνυμα.
     ΔΕΝ αφορά την ασφάλεια εξόδων: χάνονται μόνο δεδομένα επαλήθευσης. */
  if (vf !== undefined) {
    const up = !!(vf && vf.json && vf.json.vf === 1), bad = up ? (Array.isArray(vf.json.bad) ? vf.json.bad.slice(0, 8).map(x => String(x).slice(0, 80)) : []) : ['η function vf-collect δεν απαντά' + (vf && vf.status ? ' (HTTP ' + vf.status + ')' : '')];
    next.vfFails = bad.length ? (+st.vfFails || 0) + 1 : 0;
    alarm('vf', next.vfFails >= VF_FAILS, '⚠ Alkyon: πρόβλημα στη συλλογή πρόγνωσης / μετρήσεων',
      `⚠ Alkyon: η συλλογή επαλήθευσης (προγνώσεις, μετρήσεις σταθμών, πλέγμα κύματος) έχει πρόβλημα εδώ και ${next.vfFails} κύκλους (~${next.vfFails * 5} λεπτά):\n• ${bad.join('\n• ')}\nΔεν επηρεάζει την εφαρμογή ούτε την ασφάλεια εξόδων· χάνονται δεδομένα επαλήθευσης. Έλεγξε Supabase › Edge Functions › vf-collect και τα jobs alkyon-vf-*.`,
      'η συλλογή πρόγνωσης / μετρήσεων δουλεύει ξανά');
  }
  return { msgs, st: next, age };
}
