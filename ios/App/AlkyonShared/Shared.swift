// Alkyon για Apple Watch: κοινά για την εφαρμογή του ρολογιού και τα complications (WidgetKit):
// αποθήκευση (App Group, ίδια ονόματα ρυθμίσεων με το Garmin), κείμενα, ανάγνωση JSON, βαθμός της ημέρας.
import Foundation

let BC_URL = "https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/watch"
let BC_KEY = "sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA"
let APP_GROUP = "group.com.alkyonfishing.app"

// si-begin
/** Double → Int χωρίς trap (1.14.88). Τα Apple Watch Series 4–8 και SE είναι arm64_32, όπου το Int είναι 32-bit: μια τιμή έξω από τα όρια, NaN ή ∞
    κλείνει την εφαρμογή (EXC_BREAKPOINT). Εδώ: NaN/∞ → 0, αλλιώς μέσα στα όρια του Int32, ίδια συμπεριφορά σε κάθε ρολόι και στον προσομοιωτή.
    ΚΑΝΟΝΑΣ: στο ρολόι καμία μετατροπή Int(Double) απευθείας· πάντα si(...). Το ελέγχει το tests/unit/watch-arm64-32.test.mjs. */
func si(_ x: Double) -> Int { x.isFinite ? Int(max(-2147483648.0, min(2147483647.0, x))) : 0 }
// si-end
func nowS() -> Int { si(Date().timeIntervalSince1970) }

/* ---------- JSON ---------- */
typealias JO = [String: Any]
func jd(_ o: JO?, _ k: String) -> Double? { (o?[k] as? NSNumber)?.doubleValue }
func ji(_ o: JO?, _ k: String) -> Int? { (o?[k] as? NSNumber)?.intValue }
func js(_ o: JO?, _ k: String) -> String { (o?[k] as? String) ?? "" }
func jo(_ o: JO?, _ k: String) -> JO? { o?[k] as? JO }
func ja(_ o: JO?, _ k: String) -> [Any]? { o?[k] as? [Any] }
func an(_ a: [Any]?, _ i: Int) -> Double? { guard let a = a, i < a.count else { return nil }; return (a[i] as? NSNumber)?.doubleValue }

/* ---------- κείμενα (ελληνικά αν το ρολόι είναι στα ελληνικά) ---------- */
enum L {
    static var el: Bool { (Locale.preferredLanguages.first ?? "en").hasPrefix("el") }
    static func t(_ k: String, _ a: Any?...) -> String {
        var s = (el ? S.el[k] : S.en[k]) ?? S.en[k] ?? k
        for (i, v) in a.enumerated() { s = s.replacingOccurrences(of: "$\(i + 1)$", with: v.map { "\($0)" } ?? "") }
        return s.replacingOccurrences(of: "|", with: "\n")
    }
    /** κεφαλαία χωρίς τόνους (όπως οι τίτλοι στο Garmin) */
    static func up(_ s: String) -> String { s.folding(options: .diacriticInsensitive, locale: Locale(identifier: "el")).uppercased() }
    private static func f(_ x: Double, _ d: Int) -> String {
        let nf = NumberFormatter(); nf.locale = Locale(identifier: el ? "el_GR" : "en_US"); nf.minimumFractionDigits = d; nf.maximumFractionDigits = d; nf.usesGroupingSeparator = false
        return nf.string(from: NSNumber(value: x)) ?? String(x)
    }
    static func f0(_ x: Double) -> String { String(si(x.rounded())) }
    static func f1(_ x: Double) -> String { f(x, 1) }
    static func f2(_ x: Double) -> String { f(x, 2) }
}

/* ---------- αποθήκευση ---------- */
enum P {
    static let ud: UserDefaults = UserDefaults(suiteName: APP_GROUP) ?? .standard
    static let defB: [String: Bool] = ["turnAlert": true, "pressAlert": true, "nightRed": true, "bestAlert": true, "keysL": true, "health": true]
    static let defD: [String: Double] = ["pressThr": 2, "homeLat": 34.75, "homeLon": 32.42, "anchorM": 40, "boatKn": 15, "trollMin": 2.5, "trollMax": 3.5, "trollLine": 40, "leadFa": 1.0, "clrFa": 1.0]
    static func b(_ k: String) -> Bool { ud.object(forKey: k) == nil ? (defB[k] ?? false) : ud.bool(forKey: k) }
    static func setB(_ k: String, _ v: Bool) { ud.set(v, forKey: k) }
    static func d(_ k: String) -> Double { (ud.object(forKey: k) as? NSNumber)?.doubleValue ?? defD[k] ?? 0 }
    static func dn(_ k: String) -> Double? { (ud.object(forKey: k) as? NSNumber)?.doubleValue }
    static func setD(_ k: String, _ v: Double?) { if let v = v { ud.set(v, forKey: k) } else { ud.removeObject(forKey: k) } }
    static func i(_ k: String) -> Int? { (ud.object(forKey: k) as? NSNumber)?.intValue }
    static func setI(_ k: String, _ v: Int?) { if let v = v { ud.set(v, forKey: k) } else { ud.removeObject(forKey: k) } }
    static func json(_ k: String) -> Any? { guard let d = ud.data(forKey: k) else { return nil }; return try? JSONSerialization.jsonObject(with: d) }
    static func obj(_ k: String) -> JO? { json(k) as? JO }
    static func arr(_ k: String) -> [Any] { (json(k) as? [Any]) ?? [] }
    static func put(_ k: String, _ v: Any?) {
        guard let v = v, JSONSerialization.isValidJSONObject(v), let d = try? JSONSerialization.data(withJSONObject: v) else { ud.removeObject(forKey: k); return }
        ud.set(d, forKey: k)
    }
    static var code: String {
        get { clean(ud.string(forKey: "code") ?? "") }
        set { let c = clean(newValue)
              if c != clean(ud.string(forKey: "code") ?? "") { ud.removeObject(forKey: "ath") }; if c != clean(ud.string(forKey: "code") ?? "") { ud.removeObject(forKey: "aq") }   // m-watch-quiet: ούτε ο διακόπτης ησυχίας · m-watch-bestthr: άλλος κωδικός ή αποσύνδεση → το όριο του προηγούμενου λογαριασμού δεν μένει
              ud.set(c, forKey: "code") }
    }
    static func clean(_ s: String) -> String { String(s.uppercased().unicodeScalars.filter { CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789").contains($0) }) }
    static var linked: Bool { code.count >= 6 }
}

/* Μ10.22 (m-watch-quiet): ώρες ησυχίας 23:00–07:00 για τις τρεις ειδοποιήσεις παρασκηνίου (ίδιος κανόνας στο Core.kt) */
enum Quiet {
    /** λεπτό της μέρας (0..1439, ώρα του ρολογιού) μέσα στο 23:00–07:00 */
    static func hours(_ m: Int) -> Bool { m >= 1380 || m < 420 }
    /** τι κρατά το ρολόι για τον διακόπτη του κινητού: 0 = ησυχία κλειστή, 1 = ανοιχτή· οτιδήποτε άλλο (δεν ήρθε, σφάλμα) → το παλιό */
    static func keep(_ got: Int, _ old: Int) -> Int { (got == 0 || got == 1) ? got : old }
    /** σιγεί τώρα; aq 0 = ο χρήστης έκλεισε την ησυχία στο κινητό (κάθε άλλη τιμή, και το άγνωστο, = ανοιχτή)· awake = το ρολόι είναι σε έξοδο ή επιτηρεί άγκυρα·
        best + night = η «καλύτερη ώρα» με ανοιχτό τον διακόπτη «Και τη νύχτα» */
    static func mute(_ m: Int, _ aq: Int, _ awake: Bool, _ best: Bool, _ night: Bool) -> Bool { hours(m) && aq != 0 && !awake && !(best && night) }
}
/* Ε10.6 (m-watch-bestthr): από ποιον Δείκτη δονεί το «καλύτερη ώρα σε λίγο» (ίδιος κανόνας στο Core.kt) */
enum Best {
    /** το όριο που διάλεξε ο χρήστης στο κινητό (50..62), αλλιώς 56 = «Καλή» */
    static func thr(_ a: Int) -> Int { (a >= 50 && a <= 62) ? a : 56 }
    /** τι κρατά το ρολόι: νέο όριο 50..62 → αυτό· 0 = «το κινητό δεν έχει όριο» → 0· οτιδήποτε άλλο (δεν ήρθε, σφάλμα) → το παλιό */
    static func keep(_ got: Int, _ old: Int) -> Int { (got >= 50 && got <= 62) ? got : (got == 0 ? 0 : old) }
}

/* ---------- βαθμός της ημέρας για complications / Smart Stack (σαν το glance του Garmin) ---------- */
/* Μ10.12 (m-watch-honest): γιατί σήμερα δεν έχει Δείκτη. Ένας κανόνας για σελίδες και widgets (ίδιος στο Core.kt του Wear OS). */
enum Day {
    static let old = 0      // η πρόγνωση δεν είναι σημερινή → «–»
    static let night = 1    // η μέρα τελείωσε (δύση + 30′, όπως το dayOver)
    static let over = 2     // μένουν ώρες με φως και είναι ΟΛΕΣ εκτός ορίων: μόνο εδώ κόκκινο
    static let none = 3     // κάθε άλλη περίπτωση (κλειστή περίοδος, χωρίς δεδομένα, χωρίς ώρα φωτός)
    static func no(_ s: Int, _ tzMin: Int) -> Int { let x = s + tzMin * 60; return x >= 0 ? x / 86400 : -((86399 - x) / 86400) }
    static func same(_ got: Int, _ now: Int, _ tzMin: Int) -> Bool { got > 0 && no(got, tzMin) == no(now, tzMin) }
    static func isOver(_ td: JO?, _ nowMin: Int) -> Bool { guard let st = ji(td, "st") else { return false }; return nowMin + 30 > st + 60 }
    static func why(_ td: JO?, _ fresh: Bool, _ nowMin: Int) -> Int {
        if !fresh { return old }
        guard let td = td else { return none }
        if isOver(td, nowMin) { return night }
        guard let h = ja(td, "h") else { return none }
        let end = ji(td, "st").map { $0 + 30 } ?? 1440, rise = ji(td, "r") ?? 0
        var n = 0, hr = max(0, nowMin / 60)
        while hr < min(24, h.count) {
            if hr * 60 < end && (hr + 1) * 60 > rise {
                if ((h[hr] as? NSNumber)?.intValue ?? -1) >= 0 { return none }
                n += 1
            }
            hr += 1
        }
        return n > 0 ? over : none
    }
    /* δείχνουμε το αύριο μόνο αν έχει βαθμό ή αν είναι αλήθεια εκτός ορίων (όχι π.χ. σε κλειστή περίοδο: εκεί μένει το σήμερα με τον λόγο του) */
    static func tmr(_ has: Bool, _ t2: JO?) -> Bool { has || why(t2, true, 0) == over }
    static func mins(_ d: Date) -> Int { let c = Calendar.current.dateComponents([.hour, .minute], from: d); return (c.hour ?? 0) * 60 + (c.minute ?? 0) }
    static func tz(_ d: Date) -> Int { TimeZone.current.secondsFromGMT(for: d) / 60 }
}
struct DayScore { var s: Int?; var w: String; var tomorrow: Bool; var b: Int?; var v: Double?; var has: Bool; var why: Int = -1 }
enum Score {
    static func today(at now: Date = Date()) -> DayScore {
        let fc = P.obj("fc"), bg = P.obj("bgd")
        let ns = si(now.timeIntervalSince1970), tz = Day.tz(now), nm = Day.mins(now)
        let gf = ji(fc, "got") ?? 0, gb = ji(bg, "got") ?? 0
        let fresh = fc != nil && (bg == nil || gf >= gb)
        /* Μ10.12: χθεσινή πρόγνωση δεν δείχνεται ως «σήμερα»· μετά το τέλος της μέρας ο σημερινός βαθμός δεν ισχύει πια */
        let fcT = fc != nil && Day.same(gf, ns, tz), td = fcT ? jo(fc, "td") : nil
        let days = fcT ? ((ja(fc, "days") as? [JO]) ?? []) : []
        if !Day.isOver(td, nm) {
            if fresh { if let d0 = days.first, ji(d0, "s") != nil { return DayScore(s: ji(d0, "s"), w: js(d0, "w"), tomorrow: false, b: ji(d0, "b"), v: jd(d0, "v"), has: true) } }
            else if Day.same(gb, ns, tz), ji(bg, "s") != nil { return DayScore(s: ji(bg, "s"), w: js(bg, "w"), tomorrow: false, b: nil, v: nil, has: true) }
        }
        if !Day.same(max(gf, gb), ns, tz) { return DayScore(s: nil, w: "", tomorrow: false, b: nil, v: nil, has: false, why: Day.old) }
        let wy = Day.why(td, true, nm)
        if days.count > 1, Day.tmr(ji(days[1], "s") != nil, jo(fc, "t2")) { let d1 = days[1]; return DayScore(s: ji(d1, "s"), w: js(d1, "w"), tomorrow: true, b: ji(d1, "b"), v: jd(d1, "v"), has: true, why: wy) }
        return DayScore(s: nil, w: "", tomorrow: false, b: nil, v: nil, has: true, why: wy)
    }
    static func rgb(_ s: Int?) -> UInt32 { guard let s = s else { return 0xFF5A4E }; return s >= 56 ? 0x3DDC97 : s >= 50 ? 0xFFD23A : 0xFF8A50 } // Μ10.01: Καλή από 56, όπως το scoreCol της εφαρμογής (m-good 1.14.287)
}
