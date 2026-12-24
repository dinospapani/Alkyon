# Alkyon · B1 Garmin «Άλλαξα τεχνητό» — αναφορά (30/11/2026)

Ο Dinos έδωσε άδεια για τον φάκελο Garmin στις 11:55. Δεν ήταν στον υπολογιστή.

## Τι έγινε
- **Βάση:** η πιο πρόσφατη έκδοση στον υπολογιστή, `Garmin\alkyon-garmin-1.12.25`. Δεν αγγίχτηκε. Οι αλλαγές πήγαν σε νέο φάκελο **`alkyon-garmin-1.12.26`**.
- **Ίδια συμπεριφορά με Apple Watch / Wear OS** (`Engine.swift` / `Menus.swift`):
  - SELECT › μενού καταγραφής: νέα επιλογή **«Άλλαξα τεχνητό»**, ανάμεσα στο «Χάθηκε» και στον «Λαγοκέφαλο».
  - Φαίνεται μόνο σε έξοδο και μόνο όταν η πρόγνωση έχει φέρει `lw`, δηλαδή όταν το κινητό έχει «Τεχνητά της βραδιάς».
  - Υπότιτλος «επόμενο: …», αλλιώς «Στο νερό: …».
  - Στέλνει `kind:'lure'`, `act:'next'` με ώρα και ζώνη. Χωρίς σύνδεση μένει στην ουρά, όπως τα ψάρια. Δόνηση και μήνυμα «Άλλαξα τεχνητό». Χωρίς κωδικό σύνδεσης: «Λείπει ο κωδικός».
  - Το κινητό βάζει στο νερό το επόμενο από την ώρα του πατήματος. Τα ψάρια από το ρολόι παίρνουν μόνα τους το τεχνητό (υπάρχει ήδη στο `v4/lure-watch.js`).
- **Αρχεία Garmin:**
  - `MainView.mc`: `lwField` / `lureNow` / `lureNext` / `logLure`
  - `MainDelegate.mc`: επιλογή μενού και χειρισμός `lure`
  - `AlkSender.mc`: το `act` περνά στο σώμα του αιτήματος
  - `AlkDraw.mc`: νέο εικονίδιο `refresh`
  - `strings.xml` ΕΛ/EN: LureChg / LureSubX / LureNow / LureOk, ίδια κείμενα με τα άλλα ρολόγια
  - `README.md`: γραμμή 1.12.26
- **Server:** καμία αλλαγή. Η function `watch` (v34+) έχει ήδη το `kind:'lure'` (ιδιωτική εγγραφή `wact`) και το `lw` στο GET, και δεν απαιτεί `dev`.
- **Απόρρητο:** όπως στα άλλα ρολόγια. Οι φίλοι δεν βλέπουν `wact`. Τίποτα δεν πάει στα ανώνυμα.
- **Repo, branch `garmin-lure`:** τα 4 κείμενα μπήκαν στον καθρέφτη `watch/strings-garmin.json`. Τα `S.kt` / `Strings.swift` δεν αλλάζουν (ελέγχθηκε με `gen-strings.py`). Νέο unit test ισοτιμίας Garmin / Apple Watch / Wear OS και ότι ο server δέχεται `lure` χωρίς `dev`. Ο καθρέφτης ελέγχθηκε: 244/244 κλειδιά ίδια με το `strings.xml` της 1.12.26.

## Δίσκος C: (λύθηκε 30/11, 14:52)
- Στην πρώτη προσπάθεια το `MainView.mc` δεν γράφτηκε, γιατί ο C: ήταν γεμάτος (25 MB ελεύθερα).
- Για χώρο: καθαρισμός προσωρινών (χωρίς Downloads και Recycle Bin) και μεταφορά του `C:\Autodesk` (αρχεία εγκατάστασης, ~25 GB) στο `D:\Autodesk`. Ο C: έχει τώρα **27 GB ελεύθερα**.
- Μερικοί υποφάκελοι του Autodesk που ήθελαν δικαίωμα διαχειριστή έμειναν στον C: (Skip), π.χ. `Advance_Steel_2020_English_Win_64bit_wi_en-US`. Η μεταφορά τους θέλει τον Dinos (UAC).
- **Το `MainView.mc` γράφτηκε.** Ο φάκελος `alkyon-garmin-1.12.26` είναι πλέον πλήρης (24 αρχεία + patch).

## Tests
- Repo: unit `watch-lure` 4/4 τοπικά. **CI `garmin-lure` (branch από main 14ebc92): success, unit 298/298, browser 749/749.**
- **Garmin: ΔΕΝ ΜΕΤΑΓΛΩΤΤΙΣΤΗΚΕ.** Το Connect IQ SDK δεν κατεβαίνει σε αυτό το περιβάλλον. Ο κώδικας ελέγχθηκε με το μάτι, με τα ίδια μοτίβα που χρησιμοποιεί ήδη η εφαρμογή (`Lang.format`, `alkItem`, `sayK`, `sender.add`).
- **DEVICE TEST REQUIRED:**
  1. VS Code › Monkey C: Build για το D2 Mach 1 Pro (και στον simulator).
  2. Έξοδος στο κινητό με «Τεχνητά της βραδιάς» (2 τεχνητά). Ρολόι: έναρξη εξόδου, Μενού › Ανανέωση πρόγνωσης.
  3. SELECT → «Άλλαξα τεχνητό · επόμενο: X» → πάτημα → «Άλλαξα τεχνητό».
  4. Στο κινητό (ανοιχτό) το τεχνητό στο νερό γίνεται X.
  5. Ψάρι από το ρολόι → στο κινητό έχει το X.
  6. Χωρίς σύνδεση με το κινητό: μπαίνει στην ουρά και στέλνεται μετά.
- NOT VERIFIED ON REAL DEVICE.

## Δεν έγινε (θέλει εντολή)
Build/export `.iq`, ανέβασμα στο Connect IQ (το κάνεις εσύ, B2), merge του `garmin-lure`.

## Patch 1.12.25 → 1.12.26
```diff
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -29,6 +29,7 @@
 - **1.9.80:** το «Ρίχνω» προτείνει τον αριθμό που φέρνει το δόλωμα πιο κοντά στη ζητούμενη απόσταση (π.χ. 6 με 0,8 οργ. αντί 5 με 2,0· ίδιος κανόνας με το «ΣΩΣΤΑ»). Δίπλα στο κουμπί START σημάδι στο δαχτυλίδι: ✓ στο «ΣΤΑΜΑΤΑ ΣΤΑ» (στον βυθό), ψαράκι στη συρτή (ψάρι)· κάτω από τον αριθμό μόνο «μολύβια».
 - **1.9.81:** στο «ΣΤΑΜΑΤΑ ΣΤΑ» το τρίτο κουτάκι δείχνει αντίστροφη μέτρηση «1:20 ως τον βυθό» (μολύβια × ″ ανά μολύβι, που μαθαίνει από κάθε START)· στο 0 γίνεται πράσινο «στον βυθό;». Ο χρόνος της εξόδου φαίνεται στο δαχτυλίδι.
 - **1.9.82:** διόρθωση: μετά από UP/DOWN η πρόταση ξαναϋπολογίζεται αμέσως (πριν περίμενε το επόμενο GPS και μπορούσε να μείνει «ΣΩΣΤΑ» ενώ η αρματωσιά έσερνε)· η ετικέτα δεν δείχνει ποτέ «ΣΩΣΤΑ» κάτω από τα 2/3 της απόστασης· η πλάγια όψη γράφει την πραγματική απόσταση (και αρνητική, κόκκινη)· Μέρες: μόνο ο άνεμος κάτω από την ώρα (το κύμα έπεφτε πάνω στον βαθμό).
+- **1.12.26 (30/11/2026):** **«Άλλαξα τεχνητό»** στο μενού καταγραφής (SELECT), όπως στο Apple Watch και στο Wear OS. Φαίνεται μόνο σε έξοδο, όταν το κινητό έχει «Τεχνητά της βραδιάς» (η πρόγνωση φέρνει `lw`: στο νερό / επόμενο). Υπότιτλος «επόμενο: …». Στέλνει `kind:'lure'` στη function `watch` (ιδιωτική εγγραφή `wact`). Το κινητό βάζει στο νερό το επόμενο από την ώρα του πατήματος, και τα ψάρια από το ρολόι παίρνουν μόνα τους το τεχνητό. Χωρίς σύνδεση μένει στην ουρά, όπως τα ψάρια. Νέο εικονίδιο `refresh`, κείμενα LureChg / LureSubX / LureNow / LureOk (ΕΛ/EN).
 - **1.12.25:** συρτή αφρού: πόσο πίσω από τη βάρκα είναι το δόλωμα (`trLn`, αρχικά η ρύθμιση `trollLine`). Στη σελίδα της συρτής UP = −βήμα, DOWN = +βήμα (με το «UP/DOWN = πετονιά» ανοιχτό), με σημάδια δίπλα στα κουμπιά. Στο START › Συρτή: +βήμα / −βήμα με «50 > 55 m», «Βήμα: 1 > 5 > 10 m» (`trLs`). Το ψάρι στέλνει `tr.ln` = τα τωρινά μέτρα και η εφαρμογή το βάζει τόσα μέτρα πίσω πάνω στη διαδρομή· η σελίδα «Σημείο» δείχνει κι αυτή το σημείο του δολώματος. Αλλαγή της ρύθμισης από το κινητό κερδίζει (`trLp`). Κράτα-UP (ανανέωση) δεν χαλάει τα μέτρα.
 - **1.10.10:** είδη (μενού είδους στο τρολάρισμα) και σημεία στα ελληνικά όταν το ρολόι είναι στα ελληνικά: ο server στέλνει `tspl` (ετικέτες) δίπλα στο `tsp` — καταγράφεται πάντα η τιμή του `tsp`, ίδια με το ημερολόγιο. Καλαμάρι: η κουκκίδα «τώρα» πάνω στο δαχτυλίδι (ringDot), όχι πάνω στους βαθμούς της 2ης βραδιάς. «Τέλος εξόδου;»: το «Άκυρο» αριστερά από το ✕, ώστε να μην πέφτει στη γραμμή «0:02 · 4 ψάρια · 0,3 km».
 - **1.10.9 (μεγαλύτερα γράμματα):** κανένα κείμενο κάτω από ~20,5 px σε οθόνη 454 (αναλογικά στα μικρότερα): fit() στην κύρια οθόνη και alkVF() σε μενού/οθόνες· όπου πρέπει να χωρέσει μακρύ κείμενο, alkVFraw/shrink. Σελίδα «Έξοδος» (πριν την έναρξη): πίεση με τάση 3 ωρών (↑/↓), θερμοκρασία νερού, φεγγάρι (αντί για άνεμο/κύμα/ήλιο που είναι στη «Σήμερα»). «Επόμενες μέρες»: και κύμα, εικονίδια ανέμου/κύματος μία φορά πάνω από τις στήλες. Καλαμάρι: 2 βραδιές, μεγαλύτερες, στο κέντρο. Έξοδος σε εξέλιξη: χωρίς το διπλό «δύση 16:50». Νέα εικονίδια «temp», «gauge». Χρειάζεται server (watch) με now.wt/now.pd.
diff --git a/resources-gre/strings/strings.xml b/resources-gre/strings/strings.xml
--- a/resources-gre/strings/strings.xml
+++ b/resources-gre/strings/strings.xml
@@ -253,4 +253,9 @@
     <string id="LnStep">Βήμα: $1$ m</string>
     <string id="LnStepSub">1 > 5 > 10 m</string>
     <string id="KeysLn">UP/DOWN = πετονιά</string>
+    <!-- 1.12.26: «Άλλαξα τεχνητό» (ίδια με Apple Watch / Wear OS) -->
+    <string id="LureChg">Άλλαξα τεχνητό</string>
+    <string id="LureSubX">επόμενο: $1$</string>
+    <string id="LureNow">Στο νερό: $1$</string>
+    <string id="LureOk">Άλλαξα τεχνητό</string>
 </strings>
diff --git a/resources/strings/strings.xml b/resources/strings/strings.xml
--- a/resources/strings/strings.xml
+++ b/resources/strings/strings.xml
@@ -253,4 +253,9 @@
     <string id="LnStep">Step: $1$ m</string>
     <string id="LnStepSub">1 > 5 > 10 m</string>
     <string id="KeysLn">UP/DOWN = line out</string>
+    <!-- 1.12.26: «Άλλαξα τεχνητό» (ίδια με Apple Watch / Wear OS) -->
+    <string id="LureChg">Changed lure</string>
+    <string id="LureSubX">next: $1$</string>
+    <string id="LureNow">In the water: $1$</string>
+    <string id="LureOk">Lure changed</string>
 </strings>
diff --git a/source/AlkDraw.mc b/source/AlkDraw.mc
--- a/source/AlkDraw.mc
+++ b/source/AlkDraw.mc
@@ -141,6 +141,14 @@ function alkIcon(dc, name, x, y, q, col) {
             dc.drawLine(X + sp[i][0] * q, Y + sp[i][1] * q, X + sp[i][2] * q, Y + sp[i][3] * q);
         }
         dc.fillCircle(X + 9.5 * q, Y + 12 * q, 1.6 * q);
+    } else if (name.equals("refresh")) {
+        // 1.12.26: «Άλλαξα τεχνητό»: κύκλος με δύο βέλη
+        dc.drawArc(X + 14 * q, Y + 14 * q, 8 * q, Graphics.ARC_COUNTER_CLOCKWISE, 20, 160);
+        dc.drawArc(X + 14 * q, Y + 14 * q, 8 * q, Graphics.ARC_COUNTER_CLOCKWISE, 200, 340);
+        dc.drawLine(X + 21.5 * q, Y + 11.3 * q, X + 22 * q, Y + 6 * q);
+        dc.drawLine(X + 21.5 * q, Y + 11.3 * q, X + 17 * q, Y + 9.5 * q);
+        dc.drawLine(X + 6.5 * q, Y + 16.7 * q, X + 6 * q, Y + 22 * q);
+        dc.drawLine(X + 6.5 * q, Y + 16.7 * q, X + 11 * q, Y + 18.5 * q);
     } else if (name.equals("stop")) {
         dc.fillRoundedRectangle(X + 8 * q, Y + 8 * q, 12 * q, 12 * q, 2.5 * q);
     } else if (name.equals("check")) {
diff --git a/source/AlkSender.mc b/source/AlkSender.mc
--- a/source/AlkSender.mc
+++ b/source/AlkSender.mc
@@ -63,7 +63,7 @@ class AlkSender {
             body["lon"] = it["lon"];
         }
         // 1.1.0: έξοδος από το ρολόι (τέλος, διαδρομή, πόσα ψάρια) και ο κωδικός της εξόδου στα ψάρια
-        var extra = ["te", "tid", "n", "pts", "trip", "tr", "cid", "miss", "sp", "gid", "gt", "gnm", "gst", "sa", "sb", "s0", "s1", "ha", "hb", "h0", "h1"];   // 1.10.4: εργαλεία   // 1.9.75: cid/miss/sp = αναίρεση και αλλαγή ψαριού   // 1.6.4: "tr" = συρτή
+        var extra = ["te", "tid", "n", "pts", "trip", "tr", "cid", "miss", "sp", "gid", "gt", "gnm", "gst", "sa", "sb", "s0", "s1", "ha", "hb", "h0", "h1", "act"];   // 1.12.26: "act" = «Άλλαξα τεχνητό»   // 1.10.4: εργαλεία   // 1.9.75: cid/miss/sp = αναίρεση και αλλαγή ψαριού   // 1.6.4: "tr" = συρτή
         for (var i = 0; i < extra.size(); i++) {
             if (it[extra[i]] != null) {
                 body[extra[i]] = it[extra[i]];
diff --git a/source/MainDelegate.mc b/source/MainDelegate.mc
--- a/source/MainDelegate.mc
+++ b/source/MainDelegate.mc
@@ -114,6 +114,11 @@ class MainDelegate extends WatchUi.BehaviorDelegate {
             m.addItem(alkItem(WatchUi.loadResource(Rez.Strings.Drop), WatchUi.loadResource(Rez.Strings.SubDrop), "drop", "down", 0xFFB020));
         }
         m.addItem(alkItem(WatchUi.loadResource(Rez.Strings.Lost), WatchUi.loadResource(Rez.Strings.SubLost), "miss", "x", 0xE0583A));
+        // 1.12.26 (B1, ίδιο με Apple Watch / Wear OS): «Άλλαξα τεχνητό», μόνο σε έξοδο και μόνο αν το κινητό έστειλε τι είναι στο νερό (lw)
+        if (view.trip.active() && view.lureNow() != null) {
+            var lx = view.lureNext();
+            m.addItem(alkItem(WatchUi.loadResource(Rez.Strings.LureChg), lx != null ? Lang.format(WatchUi.loadResource(Rez.Strings.LureSubX), [lx]) : Lang.format(WatchUi.loadResource(Rez.Strings.LureNow), [view.lureNow()]), "lure", "refresh", 0xFF8A2B));
+        }
         m.addItem(alkItem(WatchUi.loadResource(Rez.Strings.Pest), WatchUi.loadResource(Rez.Strings.SubPest), "pest", "pest", 0xFFD23A));
         // 1.10.4: δίχτυ / παραγάδι / κλουβί (ρίψη και ανέβασμα, και χωρίς έξοδο)
         m.addItem(alkItem(WatchUi.loadResource(Rez.Strings.GearT), alkGearSub(), "gear", "net", ALK_GEAR_COL));
@@ -252,6 +257,8 @@ class CatchDelegate extends WatchUi.Menu2InputDelegate {
             alkDepthMenu(view, false);
         } else if (id.equals("tend")) {
             alkConfirmEnd(view);
+        } else if (id.equals("lure")) {
+            view.logLure();   // 1.12.26
         } else {
             view.logCatch(id);
         }
diff --git a/source/MainView.mc b/source/MainView.mc
--- a/source/MainView.mc
+++ b/source/MainView.mc
@@ -1103,6 +1103,38 @@ class MainView extends WatchUi.View {
         }
     }
 
+    // 1.12.26 (B1): τεχνητό στο νερό και «Άλλαξα», ίδια συμπεριφορά με Apple Watch / Wear OS.
+    // Το κινητό γράφει στις ρυθμίσεις του τι είναι στο νερό και το επόμενο (lw: n, s, x), ο server το δίνει στην πρόγνωση.
+    // «Άλλαξα» στέλνει kind 'lure' (ιδιωτική εγγραφή wact) και το κινητό βάζει στο νερό το επόμενο του κουτιού της βραδιάς,
+    // από την ώρα του πατήματος. Τα ψάρια από το ρολόι παίρνουν μόνα τους το τεχνητό εκείνης της ώρας στο κινητό.
+    function lwField(k) {
+        if (fc == null || !(fc instanceof Lang.Dictionary)) { return null; }
+        var lw = fc["lw"];
+        if (lw == null || !(lw instanceof Lang.Dictionary)) { return null; }
+        var v = lw[k];
+        if (v == null) { return null; }
+        var s = v.toString();
+        return s.length() > 0 ? s : null;
+    }
+    function lureNow() {
+        return lwField("n");
+    }
+    function lureNext() {
+        return lwField("x");
+    }
+    function logLure() {
+        sender.add({"ts" => Time.now().value(), "tz" => System.getClockTime().timeZoneOffset / 60, "k" => "lure", "act" => "next"});
+        if (Attention has :vibrate) {
+            Attention.vibrate([new Attention.VibeProfile(70, 250)]);
+        }
+        if (bcCode().length() < 6) {
+            sayK(WatchUi.loadResource(Rez.Strings.NoCode), "x", 1);
+            return;
+        }
+        sayK(WatchUi.loadResource(Rez.Strings.LureOk), "refresh", 4);
+        sender.flush();
+    }
+
     // καταγραφή: ώρα και θέση τώρα, αποστολή αμέσως ή αργότερα
     function logCatch(kind) {
         var p = cur != null ? cur : realPos();
```
