# Alkyon · Πακέτο υποβολής στα stores (29/11/2026, προετοιμασία)

**Συμπέρασμα:** τα κείμενα και τα στοιχεία είναι έτοιμα για αντιγραφή. Τα βάζεις εσύ στις κονσόλες, όταν δώσεις την εντολή για δημόσια κυκλοφορία. Βάση είναι το `claude/alkyon-play-listing.md` (11–15/11). Εδώ είναι μόνο **όσα αλλάζουν** από τότε, μαζί με το App Privacy της Apple. Τίποτα δεν υποβλήθηκε.

## 1. Περιγραφή (προσθήκες στο υπάρχον κείμενο)
**EN, νέες γραμμές:**
- FORECAST: `• Home answers first: today's best time, how confident the forecast is, why, and your best spot for today's wind`
- SEA MAP: `• Best spots: a place score from seabed, food, sea and your catches, with confidence; spots inside no-fishing areas are skipped` · `• Layer presets for trolling, bottom fishing, shore and safety`
- LOGBOOK: `• "Why did I catch here?": how the conditions of each catch compare with your own trips, with sample sizes` · `• Every catch shows where its conditions came from (measured, forecast, estimate) and what is missing`
- ON THE WATER: `• Big-button trip screen for wet hands: fish, lost, spot, anchor, MOB, voice` · `• Apple Watch app`
- Αφαιρείται: τίποτα. ΥΠΟΘΕΣΗ: «Garmin» μένει μόνο αν δημοσιευτεί πριν την κυκλοφορία· αλλιώς βγαίνει η γραμμή.

**EL, νέες γραμμές:**
- ΠΡΟΓΝΩΣΗ: `• Η Αρχική απαντά πρώτα: καλύτερη ώρα σήμερα, πόσο σίγουρη είναι η πρόγνωση, γιατί, και το καλύτερο σημείο σου για τον σημερινό άνεμο`
- ΧΑΡΤΗΣ: `• Καλύτερα σημεία: βαθμός τόπου από βυθό, τροφή, θάλασσα και τα ψάρια σου, με βεβαιότητα· χωρίς σημεία μέσα σε απαγορεύσεις` · `• Έτοιμοι συνδυασμοί στρωμάτων για συρτή, βυθό, ακτή και ασφάλεια`
- ΗΜΕΡΟΛΟΓΙΟ: `• «Γιατί έπιασα εδώ;»: πώς οι συνθήκες κάθε ψαριού συγκρίνονται με τις δικές σου εξόδους, με πλήθος δειγμάτων` · `• Σε κάθε ψάρι φαίνεται από πού ήρθαν οι συνθήκες (μέτρηση, πρόγνωση, εκτίμηση) και τι λείπει`
- ΣΤΗ ΘΑΛΑΣΣΑ: `• Οθόνη με μεγάλα κουμπιά για βρεγμένα χέρια: ψάρι, χάθηκε, σημείο, άγκυρα, MOB, φωνή` · `• Εφαρμογή για Apple Watch`

## 2. Play · Data safety: αλλαγές από 15/11
| Νέο από 15/11 | Τι δηλώνεται | Σημείωση |
|---|---|---|
| Στιγμιότυπο πρόγνωσης ανά έξοδο (`trip_snaps`, 1.14.104) | App activity › Other actions: **Collected**, Not shared, Purpose: Analytics, App functionality, **Optional** | Μόνο με συγκατάθεση· χωρίς θέση· σβήνεται με «Όχι» |
| Φίλοι: είδος/βάρος/ημερομηνία ψαριών σε φίλους (1.14.104) | Ήδη στο «Other user-generated content». **Not shared**: η μεταφορά γίνεται με εντολή του χρήστη σε άλλον χρήστη | Ο ορισμός «sharing» του Play εξαιρεί τις μεταφορές που ξεκινά ο χρήστης |
| Ζωντανή θέση σε φίλους μόνο σε ενεργή έξοδο | Ήδη στο «Precise location», App functionality | Ίδια εξαίρεση |
| Κωδικοί ρολογιού | Δεν είναι προσωπικά δεδομένα του χρήστη· χωρίς αλλαγή | — |

Τα υπόλοιπα μένουν όπως στον πίνακα του `alkyon-play-listing.md`. **ΥΠΟΘΕΣΗ:** το παλιό «Foreground service: not used» είναι ξεπερασμένο. Η αναφορά 25/11 λέει ότι έγινε δήλωση FGS τύπου location. Έλεγξε στην κονσόλα ότι ισχύει η δήλωση FGS.

## 3. Apple · App Privacy (ετικέτες)
| Κατηγορία | Δεδομένα | Συνδέεται με τον χρήστη | Tracking | Σκοπός |
|---|---|---|---|---|
| Location | Precise Location | Yes | No | App Functionality |
| Location | Coarse Location | No (ανώνυμα, περιοχή 0,1°) | No | Analytics, Product Personalization |
| Contact Info | Email Address, Name | Yes | No | App Functionality |
| Identifiers | User ID | Yes | No | App Functionality |
| User Content | Photos, Other User Content (ψάρια, σημειώσεις, μηνύματα) | Yes | No | App Functionality |
| Usage Data | Product Interaction (στιγμιότυπα πρόγνωσης, με συγκατάθεση) | Yes | No | Analytics |
| Diagnostics | Crash Data | No | No | App Functionality |
| Identifiers | Device ID (push token) | Yes | No | App Functionality |

- **Tracking: No** σε όλα: δεν υπάρχουν διαφημίσεις ούτε κοινή χρήση με data brokers.
- **ΥΠΟΘΕΣΗ:** τα crash logs δεν συνδέονται με λογαριασμό. Πρέπει να το επιβεβαιώσεις με τον τρόπο που στέλνει το `errlog.js`.

## 4. Screenshots
Έτοιμα (1080×1920, 9:16, πραγματική εφαρμογή 1.14.106 με demo δεδομένα, καθαρό UI), ελληνικά και αγγλικά:
1. Αρχική «Η μέρα σου» (βαθμός, βεβαιότητα, γράφημα με ανατολή/δύση)
2. «Γιατί αυτός ο βαθμός» (βεβαιότητα, γιατί, σημείο)
3. Ημερολόγιο (μενού διαστήματος)
4. Ψάρι: «Γιατί έπιασα εδώ;»
5. Πρόγνωση (ημέρες, καλύτερη ώρα, Τσίμπημα/Θάλασσα)

**Λείπουν (από συσκευή, με το τωρινό καθαρό UI):**
- χάρτης με στρώμα ανέμου ή κύματος
- «Μεγάλα κουμπιά» σε πραγματική έξοδο
- Apple Watch

Στο περιβάλλον δοκιμής τα tiles του χάρτη είναι κλειστά, άρα αυτά τα screenshots δεν γίνονται εδώ.

## 5. Play · αίτηση για production (μετά τις 14 μέρες, ~4/12)
Προσχέδιο απαντήσεων (ερωτηματολόγιο closed test):
- **Πώς βρήκατε testers:** φίλοι και ψαράδες από την Κύπρο, με πρόσκληση και λίστα email. Επίσης λίστα αναμονής από το alkyonfishing.com.
- **Τι feedback πήρατε / τι αλλάξατε:**
  - πρόγνωση πιο κατανοητή (Αρχική «απάντηση πρώτα»)
  - χάρτης με λιγότερο θόρυβο (περιγράμματα μεγάλων περιοχών, συνδυασμοί στρωμάτων)
  - απόρρητο φίλων (μόνο βασικά στοιχεία)
  - γρηγορότερη καταγραφή στη βάρκα (μεγάλα κουμπιά)
- **Πόσο έτοιμη είναι:** 1.14.106, εκδόσεις σχεδόν καθημερινά από 11/11. Τα tests (unit, server, SQL, browser) τρέχουν σε κάθε αλλαγή.

## 6. Ρολόγια
- **Wear OS:**
  - Play Console › Release › Setup › Advanced settings › Form factors › Wear OS: **opt-in** (εσύ).
  - Μετά, εγώ: `WEAR_ON=1` (μεταβλητή GitHub), build και ανέβασμα στο Wear OS internal (με έγκριση).
- **Garmin Connect IQ:** δημοσίευση από τον λογαριασμό σου στη Garmin. Πρόταση: μετά την πρώτη κυκλοφορία.
