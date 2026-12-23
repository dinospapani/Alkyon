// m-safety-text (Dinos 22/12/2026 20:24, 21:10): κείμενα ειδοποίησης καθυστέρησης. Μόνο κείμενα, καμία αλλαγή λογικής.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const mod = () => import('../../safety-job.mjs');
const T = (o = {}) => Object.assign({ user_name: 'Constantinos', due_at: '2026-12-22T17:26:00Z', last_at: '2026-12-22T17:42:00Z', prof: 'boat', tz: 'Asia/Nicosia', lang: 'el' }, o);

test('1 · έναρξη: γράφει την ώρα ειδοποίησης (επιστροφή + περιθώριο της εξόδου), όχι «θα ειδοποιηθείς αν…»', async () => {
  const { safetyMsg } = await mod();
  const el = safetyMsg('start', T());
  assert.match(el, /Επιστροφή στις 19:26\. Αν δεν επιβεβαιώσει ότι γύρισε ως τις 19:41, θα σου στείλουμε εδώ ειδοποίηση\./);
  assert.match(safetyMsg('start', T({ grace_min: 30 })), /ως τις 19:56/, 'περιθώριο της εξόδου, όχι σταθερά 15′');
  assert.match(safetyMsg('start', T({ lang: 'en' })), /Due back at 19:26\. If they do not confirm they are back by 19:41, we will send you an alert here\./);
});
test('2 · έναρξη: σήμα / μπαταρία χωρίς υπόσχεση άμεσης ειδοποίησης· ο έλεγχος σιωπής μόνο όταν μπορεί να τρέξει', async () => {
  const { safetyMsg } = await mod();
  const a = safetyMsg('start', T({ silence_min: 90 }));
  assert.match(a, /Τη στέλνει ο server του Alkyon, ακόμα κι αν το κινητό που έχει μαζί στην έξοδο χάσει σήμα ή σβήσει\.$/);
  assert.doesNotMatch(a, /χαθεί η επαφή μαζί του|είσαι καλά|έρχεται ακόμα/);
  const b = safetyMsg('start', T({ silence_min: 90 }), { selfTg: true });
  assert.match(b, /για περίπου 90 λεπτά .*«είσαι καλά;», μπορεί να σου στείλουμε ειδοποίηση νωρίτερα\.$/);
  assert.doesNotMatch(safetyMsg('start', T({ silence_min: 0 }), { selfTg: true }), /είσαι καλά/);
  assert.doesNotMatch(safetyMsg('start', T({ silence_min: 90, prof: 'spear' }), { selfTg: true }), /είσαι καλά/, 'στο ψαροντούφεκο ο έλεγχος σιωπής δεν τρέχει');
  assert.match(fs.readFileSync(new URL('../../safety-job.mjs', import.meta.url), 'utf8'), /startText = \(t, c\) => safetyMsg\('start', t, \{ selfTg: !!\(c && c\.self_chat_id != null && TG\) \}\)/);
});
test('3 · 1η / 2η: «Πάρε τηλέφωνο: όνομα», χωρίς όνομα όταν δεν υπάρχει· ο αριθμός ανάγκης όπως πριν', async () => {
  const { safetyMsg } = await mod();
  assert.match(safetyMsg('overdue', T(), {}), /Πάρε τώρα τηλέφωνο \(Constantinos\)\. Αν δεν απαντά, κάλεσε το 112\./);
  assert.match(safetyMsg('overdue', T({ user_name: '' }), {}), /\nΠάρε τώρα τηλέφωνο\. Αν δεν απαντά/);
  assert.match(safetyMsg('overdue', T({ em: '911', lang: 'en' }), {}), /Call Constantinos now\. If there is no answer, call 911\./);
  assert.doesNotMatch(safetyMsg('overdue', T(), {}) + safetyMsg('overdue2', T(), {}) + safetyMsg('silence', T(), { age: 95 }), /τον\/την|Try calling/);
});
test('4 · η 1η λέει ότι ακολουθεί 2η σε ~30′, η 2η ότι είναι η τελευταία αυτόματη· ο κώδικας στέλνει 2η μόνο μία φορά', async () => {
  const m = await mod(), { safetyMsg } = m;
  assert.equal(m.SAFE_ESCALATE_MIN, 30);
  assert.match(safetyMsg('overdue', T(), {}), /Μην περιμένεις τη δεύτερη ειδοποίηση: θα σταλεί σε περίπου 30 λεπτά αν δεν επιβεβαιώσει\.$/);
  assert.match(safetyMsg('overdue2', T(), {}), /Δεν θα σταλεί άλλη αυτόματη ειδοποίηση για αυτή την ώρα επιστροφής\. Θα σου γράψουμε μόνο αν επιβεβαιώσει ότι γύρισε ή αλλάξει ώρα\.$/);
  assert.match(safetyMsg('overdue2', T({ lang: 'en' }), {}), /No further automatic alert will be sent for this return time\./);
  const src = fs.readFileSync(new URL('../../safety-job.mjs', import.meta.url), 'utf8');
  assert.match(src, /claim\(t\.id, 'alert2_at=is\.null', \{ alert2_at: nowIso \}\)/, 'η 2η κλειδώνει με alert2_at: δεν υπάρχει 3η');
  assert.equal((src.match(/safetyMsg\('overdue2'/g) || []).length, 1);
});
test('7 · παράταση: ώρα ειδοποίησης = νέα ώρα + περιθώριο', async () => {
  const { safetyMsg } = await mod();
  assert.match(safetyMsg('ext', T({ due_at: '2026-12-22T19:16:00Z' }), { prev: '2026-12-22T18:46:00Z' }), /νέα ώρα επιστροφής 21:16 \(ήταν 20:46\).*Αν δεν επιβεβαιώσει ότι γύρισε ως τις 21:31, θα σου στείλουμε εδώ ειδοποίηση\.$/);
});
test('5, 6 · εφαρμογή: ώρα αντί «σε λίγα λεπτά»· «χωρίς ψάρια» μόνο μετά το «Δεν έπιασα τίποτα»', () => {
  const s = fs.readFileSync(new URL('../../v4/trip.js', import.meta.url), 'utf8');
  assert.doesNotMatch(s, /ειδοποιείται σε λίγα λεπτά|is alerted within minutes/);
  assert.match(s, /Date\.now\(\)<dueFor\(s\)\+DUE_GRACE\?cap\(who\(s\)\)\+T\(' ειδοποιείται περίπου στις ',' is alerted at about '\)\+hm\(dueFor\(s\)\+DUE_GRACE\)/);
  assert.match(s, /lt\?\(!\(chanOk\(s\)&&s\.synced!==false\)\?T\('Η επαφή σου ΔΕΝ ειδοποιείται αυτόματα τώρα/, 'χωρίς κανάλι ή χωρίς server: το λέει καθαρά');
  assert.doesNotMatch(s, /ειδοποιείται τώρα\./);
  assert.doesNotMatch(s, /χωρίς ψάρια \(κρατήθηκε/);
  assert.match(s, /set\('none',\{rate:0\}\); try\{ B\.toast\(T\('Γράφτηκε ως έξοδος χωρίς ψάρια/);
});
