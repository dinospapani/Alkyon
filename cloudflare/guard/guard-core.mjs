// Alkyon · guard-core (r-overdue Β, 15/12/2026): καθαρή απόφαση του φύλακα του server, χωρίς δίκτυο (για tests).
// Γιατί: το watchdog του GitHub (watchdog.yml, «κάθε 30′») στην πράξη τρέχει 1–2 φορές τη μέρα, γιατί το GitHub καθυστερεί/παραλείπει
// τα προγραμματισμένα workflows. Ο έλεγχος ασφαλείας («Δεν γύρισα») τρέχει από το pg_cron κάθε 5′ στο quick-processor· αν σταματήσει,
// ο Dinos πρέπει να το μάθει σε λεπτά, όχι σε ώρες. Ο φύλακας τρέχει στο Cloudflare (cron κάθε 5′), ανεξάρτητα από Supabase και GitHub.
export const MAX_AGE_MIN = 15;     // ο έλεγχος ασφαλείας τρέχει κάθε 5′ → 15′ χωρίς heartbeat = 3 χαμένες εκτελέσεις
export const SAFE_FAILS = 2;       // 2 συνεχόμενες αποτυχίες (10′)
export const REPEAT_MS = 6 * 3600000;
export const VF_JOBS = [['fc', 'προγνώσεις'], ['obs', 'μετρήσεις σταθμών'], ['grid', 'πλέγμα κύματος']];
/* οι μόνοι κωδικοί που δέχεται ο φύλακας από το vf-collect?health=1 (ό,τι άλλο αγνοείται: ποτέ ελεύθερο κείμενο στα μηνύματα) */
export const VF_WHY = { stale: 'δεν έχει τρέξει (το cron ή η function σταμάτησε)', no_ok: 'τρέχει, αλλά πολλές ώρες χωρίς καθαρή εκτέλεση', never_ok: 'δεν έχει ολοκληρώσει ποτέ καθαρή εκτέλεση',
  no_state: 'δεν έχει τρέξει ποτέ (δεν υπάρχει κατάσταση)', failing: 'τρέχει, αλλά δεν παίρνει δεδομένα από κανένα μοντέλο', alert: 'ο συλλέκτης έγραψε ειδοποίηση (alert)', error: 'σφάλμα στον συλλέκτη',
  stopped: 'σταμάτησε μόνη της (όριο χώρου στη βάση)', stuck: 'πηγή που στέλνει μόνο παλιές μετρήσεις', moved: 'σταθμός που άλλαξε θέση', failed: 'όλες οι πηγές μετρήσεων απέτυχαν',
  cor_capped: 'μέτρηση με πάρα πολλές διορθώσεις', cor_overflow: 'διόρθωση που δεν χώρεσε στο ιστορικό', unknown: 'πρόβλημα που ο φύλακας δεν αναγνωρίζει (δες την κατάσταση του συλλέκτη)' };
export const VF_FAILS = 2;         // m-wave-alert (21/12/2026): πρόβλημα στη συλλογή πρόγνωσης/μετρήσεων μόνο μετά από 2 συνεχόμενους κύκλους (10′)
export const WATCH_FAILS = 2;      // m-guard-watch (23/12/2026): η function των ρολογιών «δεν απαντά» μόνο μετά από 2 συνεχόμενους κύκλους (23/12 04:30: ένα χαμένο αίτημα έδωσε ψεύτικο email)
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
  /* μετρητής συνεχόμενων «κακών» κύκλων ανά πρόβλημα (m-wave-alert· από 23/12 και για το watch): μήνυμα μόνο όταν φτάσει το όριο ή αν είναι ήδη «κάτω»·
     ο μετρητής γράφεται ΠΑΝΩ στην κατάσταση του alarm (down / alerted / since δεν χάνονται). */
  const count = (key, bad, subject, text, okText, need = VF_FAILS) => { const s = st[key] || {}, fails = bad ? (+s.fails || 0) + 1 : 0;
    alarm(key, bad && (fails >= need || !!s.down), subject, text(fails), okText); next[key] = { ...(next[key] || s), fails }; };
  /* 3) η function «watch» των ρολογιών. m-guard-watch: ο Worker ρωτά ΜΙΑ φορά ανά κύκλο· ένα χαμένο αίτημα δεν είναι βλάβη → 2 κύκλοι στη σειρά.
     Όσο η κατάσταση του φύλακα δεν διαβάζεται (ο Worker δίνει άδεια κατάσταση) ο μετρητής ξεκινά από 1 και δεν ειδοποιεί: βγαίνει ήδη χωριστό μήνυμα γι' αυτό. */
  if (watch !== undefined) {
    const alive = !!(watch && watch.json && watch.json.watch === 1);
    count('watch', !alive, '⚠ Alkyon: τα ρολόγια δεν παίρνουν δεδομένα',
      n => `⚠ Alkyon watch: η function των ρολογιών δεν απαντά εδώ και ${n} ελέγχους (~${n * 5} λεπτά)${watch && watch.status ? ' (HTTP ' + watch.status + ')' : ''}.`, 'η function των ρολογιών απαντά ξανά', WATCH_FAILS);
  }
  /* 4) m-wave-alert: η συλλογή επαλήθευσης (vf-collect: προγνώσεις, μετρήσεις σταθμών, πλέγμα κύματος). vf = {status, json} ή null (δεν απάντησε)·
     undefined = δεν ελέγχθηκε σε αυτόν τον κύκλο (τίποτα δεν αλλάζει). Τα όρια ζουν στο vf-collect?health=1· εδώ: 2 κύκλοι στη σειρά πριν από το
     μήνυμα και ΧΩΡΙΣΤΗ κατάσταση ανά εργασία (ένα πρόβλημα στο πλέγμα δεν κρύβει για 6 ώρες ότι σταμάτησαν και οι μετρήσεις).
     off (VF_OFF=1, σκόπιμο σταμάτημα) = παύση: ούτε βλάβη ούτε «ξανά εντάξει», η κατάσταση μένει όπως ήταν. */
  if (vf !== undefined) {
    /* «απαντά» μόνο με HTTP 2xx, vf === 1 ΚΑΙ έγκυρη δομή: και οι τρεις εργασίες με λίστα flags. Ελλιπής απάντηση = «δεν απαντά» (η κατάσταση των
       εργασιών δεν αγγίζεται), ώστε να μην μπορεί να κλείσει ψεύτικα έναν ανοιχτό συναγερμό. */
    const J = vf && vf.status >= 200 && vf.status < 300 && vf.json && vf.json.vf === 1 && vf.json.jobs && typeof vf.json.jobs === 'object' ? vf.json.jobs : null;
    const up = !!J && VF_JOBS.every(([k]) => J[k] && Array.isArray(J[k].flags));
    const tail = '\nΗ συλλογή χρησιμοποιείται για την αξιολόγηση των προγνώσεων. Οι λειτουργίες ασφαλείας παρακολουθούνται χωριστά.\nΈλεγξε Supabase › Edge Functions › vf-collect και τα jobs alkyon-vf-*.';
    if (!(up && vf.json.off)) {
      count('vf', !up, '⚠ Alkyon: η συλλογή πρόγνωσης / μετρήσεων δεν απαντά',
        n => `⚠ Alkyon: η function της συλλογής (vf-collect) δεν απαντά εδώ και ${n} κύκλους (~${n * 5} λεπτά)${vf && vf.status ? ' (HTTP ' + vf.status + ')' : ''}. Δεν ξέρουμε αν μαζεύονται δεδομένα.` + tail,
        'η function της συλλογής (vf-collect) απαντά ξανά');
      if (up) for (const [k, nm] of VF_JOBS) {
        /* κωδικός που δεν ξέρουμε (νεότερος συλλέκτης) μετρά ως πρόβλημα με γενική περιγραφή: ποτέ το ίδιο το κείμενο, ποτέ «υγιές» */
        const j = J[k], fl = [...new Set(j.flags.map(x => (typeof x === 'string' && VF_WHY[x] && x !== 'unknown' ? x : 'unknown')))].slice(0, 8);
        const ago = j && Number.isFinite(j.try_min) ? ` Τελευταία εκτέλεση πριν από ${j.try_min} λεπτά.` : '';
        count('vf-' + k, fl.length > 0, '⚠ Alkyon: πρόβλημα στη συλλογή — ' + nm,
          n => `⚠ Alkyon — συλλογή: ${nm}. Πρόβλημα εδώ και ${n} ελέγχους (~${n * 5} λεπτά):\n• ${fl.map(x => VF_WHY[x]).join('\n• ')}\n${ago}`.trimEnd() + tail,
          'η συλλογή (' + nm + ') δουλεύει ξανά');
      }
    }
  }
  return { msgs, st: next, age };
}
