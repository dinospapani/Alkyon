# Alkyon · Handoff 04/12/2026 (18:30 Κύπρου)

**Ξεκίνα από εδώ.** Prompt νέας συζήτησης: `claude/alkyon-prompt-next-2026-12-04.md`.
Αντικαθιστά το `claude/alkyon-handoff-2026-12-03.md`. Το πλάνο μένει το `claude/alkyon-master-plan-final-2026-12-02.md` (Μέρη Α–Ι), και το πρωτότυπο σχέδιο είναι στο `claude/alkyon-complete-master-plan-2026-12-01.md`.

---

## 1. Κατάσταση τώρα
| | Τιμή |
|---|---|
| Repo | `dinospapani/Alkyon` · κώδικας `v4/` · tests `tests/run.py` (~50′) και `tests/unit/` |
| main | **`8eed99f`**: merge `tackle-3d` πάνω στο `c1e921a` (merge `perf-apps`). CI ✓ · web Cloudflare ✓ (alkyonfishing.com) |
| Έκδοση | **1.14.120** |
| Play Internal | 1014120 ✓ «Available to internal testers» |
| Play Closed-Alpha | 1014120 στάλθηκε για έλεγχο 4/12 ~01:20 («Changes in review»). **Να ελεγχθεί αν εγκρίθηκε** (Publishing overview) |
| TestFlight | 1014120.183 · εσωτερικοί `IN_BETA_TESTING` · What to Test · 12 individual testers · εξωτερικοί όχι |
| Wear OS | μένει 1.14.119 (καμία αλλαγή ρολογιού) |
| Ανοιχτό branch | `packs-a` `cda18f7`: Packs (α), CI ✓, **όχι merge** μέχρι εντολή. Βάση του είναι το `perf-apps`, που μπήκε ήδη στο main, άρα κάνει merge καθαρά |

## 2. Τι έγινε (σύνοψη)
**Μέρος Δ του master plan, στο main:**
1. §16 Σύνοψη εξόδου (`trip-summary`) ✅
2. §19 Πλοήγηση: ξέρες, απόκλιση, διόρθωση πορείας (`nav-safety`, `route-safe`) ✅ · ναυτικά σήματα (`seamarks-info`) · ενιαία ναυάγια (`wrecks-unified`)
3. §20 Offline: λίστα περιοχών, όριο, «Έλεγχος πριν βγεις» (`offline-areas`) ✅
4. §21 Ποιότητα δεδομένων σε Πρόγνωση/Χάρτη (`data-quality`) ✅
5. §18 Φωνή χωρίς σήμα (`voice-offline`) ✅
6. §17 Λειτουργία ψαρέματος: ζωντανές τιμές στην πάνω μπάρα (`fishing-live`) ✅
7. §25 Ζώνες ώρας σε ιστορικό/στατιστικά (`tz-history`) ✅
8. §12 Καλύτερη ώρα ανά σημείο (`spot-best-time`) ✅
9. §22 Απόδοση (`perf-apps`: άνεμος, κοντινά σημάδια, μέτρηση εκκίνησης) ✅ · 📱 μέτρηση σε Galaxy/iPhone δεν έγινε
- `design-lock` (κλείδωμα μεταβλητών σχεδίασης με test) ✅

**Εμφάνιση (3–4/12):** Εξοπλισμός με εικόνες 3D από το ChatGPT. Τα τεχνητά βάφονται με τα χρώματα του χρήστη. 23 τεχνητά σε ομάδες, νέες κάρτες, «Αποθήκευση» πάντα κάτω. Αναφορά: `claude/alkyon-1.14.120-tackle-3d-release-2026-12-04.md`, prompts: `claude/alkyon-lure-ai-prompts-2026-12-03.md`.

## 3. Τι μένει για να τελειώσει η εφαρμογή (σειρά)
### Α. Κώδικας (Μέρος Δ, ό,τι λείπει)
1. **§13 Packs (α):** merge του `packs-a` (θέλει εντολή). Μετά Packs (β): μία χώρα/ομάδα ειδών ανά branch (πρώτα νόμοι Κύπρου/Ελλάδας από το `guide-core.js`, σειρά φόρτωσης πριν το `i18n-en.js`), και στο τέλος αφαίρεση των παλιών αρχείων.
2. **§26 Parser registry εισαγωγών** (`import-registry`): ένα μητρώο, κάθε μορφή αρχείου ένας parser με «αναγνώριση» και «ανάγνωση». Ίδια αποτελέσματα στα υπάρχοντα tests εισαγωγής.
3. **`small-1203`:** «Τι μου δουλεύει» με μέγεθος καλαμαριών/σουπιών · απόσταση στον «Λογαριασμό» · «Αναφορά προβλήματος» · watchdog (αποτυχίες ανά βήμα, ειδοποίηση μετά από 3 αποτυχίες του ελέγχου ασφαλείας, UptimeRobot).
4. **Εικόνες 3D που λείπουν:** ψαροντούφεκο, βέργα, λάστιχο, μαχαίρι (το ChatGPT αρνήθηκε το ψαροντούφεκο ως «όπλο»). Επιλογές: άλλο εργαλείο, illustrator, ή μένουν τα SVG.
5. **Φάση I, τελικό UX:** πέρασμα σε όλες τις οθόνες με τον κανόνα §35 (Δεδομένα → Τι σημαίνει → Τι να κάνω → Επόμενη κίνηση)· έλεγχος ≥12 px, ≥4,5:1, ≥44 px και στις νέες οθόνες.

### Β. Δοκιμές στη θάλασσα / στη συσκευή (Dinos · NOT VERIFIED ON REAL DEVICE)
- **Πύλη σκάφους, Android ΚΑΙ iPhone:** GPS παρασκηνίου, παλμός με κλειδωμένη οθόνη 30′+, SOS, MOB, άγκυρα, επιστροφή, μπαταρία, χωρίς σήμα.
- Ρολόγια: Galaxy Watch / Apple Watch (ένωση εξόδου, λήξη από το ρολόι).
- Φίλοι με 2 λογαριασμούς, συγκατάθεση, κρύψιμο ζωντανής θέσης.
- Ανάγνωση στον ήλιο.
- Όλα τα νέα του 3/12: σύνοψη εξόδου, πλοήγηση (ξέρες/απόκλιση/«Πήγαινε εκεί»), χάρτες offline και «Έλεγχος πριν βγεις», ενδείξεις ποιότητας, φωνή χωρίς σήμα, πάνω μπάρα ψαρέματος, ώρες σε άλλη ζώνη, καλύτερη ώρα σημείου.
- **Εξοπλισμός 3D:** βάψιμο σε Android/iPhone (μάσκες CSS στο WebView), sticky «Αποθήκευση», 3 στήλες σε μικρό κινητό.
- Μέτρηση εκκίνησης σε Galaxy και iPhone (στόχος < 3″).
- Της 1.14.119: καλαμάρι/σουπιά από τη λίστα στο iPhone, ✕ στο Library, μενού σημείου, habitat Κύπρου, μετακίνηση pin στο Android.

### Γ. Stores (προετοιμασία, χωρίς δημοσίευση)
- **Play:** αίτηση production (δεν είναι κυκλοφορία) · ≥12 testers × 14 μέρες στο Closed · Data safety για τα νέα (φωτογραφία προφίλ, χώρα από θέση, ζώνη ώρας) · καταχώριση ΕΛ/EN · screenshots με καθαρό χάρτη (και τον νέο Εξοπλισμό).
- **Apple:** σωστή έκδοση αντί για «1.0» · screenshots iPhone 6,9″ / iPad 13″ · App Privacy · ηλικιακή διαβάθμιση · λογαριασμός για τους ελεγκτές.
- **Garmin:** δημόσιο 1.12.29 (ήταν σε έλεγχο).
- Site / social: νέα screenshots, badges, TikTok σειρά.

### Δ. Αποφάσεις Dinos πριν την κυκλοφορία
1. **Άδειες δεδομένων για εμπορική χρήση (το πιο σημαντικό):** Open-Meteo (το δωρεάν πλάνο είναι μη εμπορικό), RainViewer (μόνο προσωπική χρήση), όροι Esri.
2. Web εφαρμογή ναι/όχι (αν όχι: το `/v4/` ανακατευθύνει στα stores).
3. Κυκλοφορία Play σταδιακά 10% → 50% → 100%.
4. Supabase Pro (χωρίς παύση, καθημερινά αντίγραφα).
5. Συνδρομή €1,99/μήνα: από την πρώτη μέρα ή αργότερα.
6. Ημερομηνία υποψήφιας έκδοσης και πάγωμα λειτουργιών.
7. Αν και πότε μπαίνουν τα έγγραφα άλλων συνεδριών: «rod button» (`claude/alkyon-rod-button-*`), Ακάμας 3D (`claude/alkyon-akamas-3d-prototype-2026-12-02.md`).
8. Νέες πηγές ναυαγίων (OSM όλου του κόσμου, NOAA): ΣΤΟΠ μέχρι έγκριση. «Πήγαινε εκεί» με κύμα/άνεμο: μόνο αν το ζητήσει.

### Ε. Μετά την κυκλοφορία
§31 οργάνωση κώδικα, §32 i18n με κλειδιά (3η γλώσσα), §27/§33 κοινότητα και ML όταν ανοίξει το κλείδωμα 150 εξόδων / 10 χρηστών / 30 με ψάρι, Packs (β) για όσες χώρες λείπουν, παλίρροια 3D, Copernicus global, Navionics.

**Ορισμός «τέλος» (§36):** Α1–Α3 στο main με πράσινα tests + δοκιμές Β έγιναν + πακέτο stores και άδειες (Γ, Δ1) έτοιμα + **ρητή εντολή Dinos**. Ως τότε: NOT PRODUCT-COMPLETE · Do not release.

---

## 4. Κανόνες εργασίας (Dinos)
- **Πριν από κάθε task: σύντομο brief** (τι υπάρχει, τι θα κάνω, τι δεν αλλάζει, προεπιλογές) και **αναμονή για «ναι»**.
- Όταν στέλνει πλάνο με «ΠΡΙΝ ΠΡΟΧΩΡΗΣΕΙΣ ΠΕΣ ΜΟΥ ΑΝ ΣΥΜΦΩΝΕΙΣ»: πρώτα συμφωνώ/διαφωνώ, μετά αναμονή.
- Πάντα να λέω αν αυτό που προτείνω είναι το καλύτερο που μπορώ ή να προτείνω καλύτερο. Σιγουριά και διπλός έλεγχος πριν απαντήσω.
- Ένα branch ανά task, **χωρίς merge/deploy/build/upload χωρίς εντολή**. Αναφορά στο Project. «NOT VERIFIED ON REAL DEVICE» όπου ισχύει.
- Πολλά branches μαζί: **στοιβαγμένα**· merge με τη σειρά μετά από CI ✓. Συγκρούσεις στο `v4/sw.js` (SHELL) και στο `v4/help.js` («Τι νέο»): κρατιούνται και οι δύο γραμμές.
- **Force push δεν επιτρέπεται**, ούτε revert ή χαλάρωση tests.
- AlkyonScore, βάρη, Best Spots, ML: δεν αλλάζουν χωρίς ρητή έγκριση.
- ΕΛ/EN σε κάθε νέο κείμενο· `help.js` («Τι νέο», «Πώς δουλεύει») σε κάθε αλλαγή.
- Έλεγχοι οθόνης **μόνο με τον καθαρό χάρτη**.
- Αρχεία για τον υπολογιστή του: `D:\Alkyon` (λήψεις στο `D:\Alkyon\Downloads`). Μενού κινητού στα αγγλικά.
- Δεν ανοίγει παράλληλες συζητήσεις στα ίδια branches.
- Όταν μακρύνει η συζήτηση: handoff στο Project και πρόταση για νέα.

## 5. Πρακτικά
- **Push:** `add_repo` με access push (dinospapani/Alkyon), clone στο `/home/claude/alkyon`, `git -c push.negotiate=true push`.
- **Workflows με το χέρι** (μετά το add_repo push, το proxy βάζει τη σύνδεση):
  `curl -X POST -H "Accept: application/vnd.github+json" -H "Content-Type: application/json" https://api.github.com/repos/dinospapani/alkyon/actions/workflows/<wf>.yml/dispatches -d '{"ref":"main","inputs":{...}}'` → 204.
  Android: `android.yml` `{"track":"none"}` → AAB στο κλαδί `play-aab`. iOS: `ios.yml` `{"upload":"true"}` → TestFlight. Κατάσταση: `GET .../actions/runs?branch=main`.
- **Έκδοση:** `version.js` (`ALKYON_VERSION`), `v4/sw.js` (`const V`), «Τι νέο» στο `v4/help.js`. versionCode = 1014xxx.
- **Play Console** (built-in browser, συνδεδεμένος): AAB από `raw.githubusercontent.com/dinospapani/Alkyon/<play-aab commit>/alkyon.aab` σε κομμάτια Range 4 MiB μέσα στη σελίδα, έλεγχος git SHA-1 (`blob <size>\0`+data), DataTransfer στο input `.aab`. Internal: Next → Save and publish → επιβεβαίωση. Closed-Alpha: Promote release → Closed testing - Alpha → Next → Save → Publishing overview → «Send changes for review». Αν δεν πιάνει το κλικ, πάτα το κουμπί με JS.
- **App Store Connect** (built-in browser): `/iris/v1` με credentials include· What to Test = `betaBuildLocalizations` PATCH· individual testers = αντιγραφή από το προηγούμενο build.
- **ChatGPT για εικόνες:** Claude in Chrome (συνδεδεμένο), `file_upload` από `/home/claude/...`, λήψη με `<a download>` → `C:\Users\dinos\Downloads` (πρόσβαση φακέλου δίνεται από την εφαρμογή Claude desktop). Το javascript_tool του Chrome κόβεται στα 45″. Νέες εικόνες: `tools/tackle-art/mk3d.py` (βαμμένες) ή `--fixed`, μετά `tools/tackle-art/t3list.py`.
- **Έλεγχος οθόνης τοπικά:** Playwright με route που σερβίρει το repo (`https://x.test/v4/#tackle`). Keys στο localStorage: `alkyon-onboard`, `alkyon-contrib-asked`, `alkyon-askfp=0`, `alkyon-fprof-done`, `alkyon-fprof="boat"`, `alkyon-v4-news`.
- Το `alkyonfishing.com` δεν είναι προσβάσιμο από το shell (proxy 403)· έλεγχος μέσω browser.
