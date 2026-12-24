// Alkyon · έλεγχοι λογικής του Apple Watch που τρέχουν στο CI (macOS), χωρίς ρολόι:
//   swiftc ios/App/AlkyonShared/Shared.swift ios/App/AlkyonShared/Strings.swift ios/App/AlkyonWatch/Core.swift watch/tests/main.swift -o /tmp/wt && /tmp/wt
// 1.14.88: το 🐟 έκλεινε την εφαρμογή στα Series 4–8 / SE (arm64_32, Int 32-bit) γιατί το Int(ms()) ξεχείλιζε. Ο προσομοιωτής είναι 64-bit και δεν το έπιανε.
// Εδώ ελέγχεται με τα όρια του Int32 ότι καμία τιμή που βγάζει το si() δεν θα έκανε trap σε 32-bit, και ότι η έξοδος αποθηκεύεται και συνεχίζει.
import Foundation

var fails = 0
func check(_ name: String, _ ok: Bool) { if ok { print("  ok   " + name) } else { fails += 1; print("  FAIL " + name) } }
func fits32(_ v: Int) -> Bool { Int32(exactly: v) != nil }

let ms = Date().timeIntervalSince1970 * 1000
check("the old expression would trap on a 32-bit Int: ms() does not fit in Int32", Int32(exactly: ms.rounded()) == nil)
let rem = si(ms.truncatingRemainder(dividingBy: 1000))
check("catch id suffix is 0…999 and fits in 32 bits", rem >= 0 && rem <= 999 && fits32(rem))
check("si(1.8e12) is clamped to Int32.max", si(1.8e12) == 2147483647)
check("si(-1.8e12) is clamped to Int32.min", si(-1.8e12) == -2147483648)
check("si(NaN) = 0, si(∞) = 0, si(-∞) = 0", si(Double.nan) == 0 && si(Double.infinity) == 0 && si(-Double.infinity) == 0)
check("si keeps ordinary values", si(12.9) == 12 && si(-3.2) == -3 && si(0) == 0)
for x in [ms, ms * 1000, 1e300, -1e300, Double.greatestFiniteMagnitude, 4294967296.0, 2147483647.5, -2147483648.5] { check("si(\(x)) fits in 32 bits", fits32(si(x))) }
// ETA στη σελίδα Spot: ταχύτητα 0 από τις ρυθμίσεις δεν διαιρεί πια με το μηδέν
let dm = 5000.0, sp = 0.0
check("spot ETA with speed 0 is finite and bounded", si(min(99999, (dm / 1852) / max(sp, 0.5) * 60)) == 323)
check("division by a zero setting no longer traps", si((10.0 - 1.0) / 0.0) == 0 && si(0.0 / 0.0) == 0)
check("nowS() fits in 32 bits", fits32(nowS()))

// αποθήκευση και συνέχιση της εξόδου
let t = Track(); t.begin()
t.onPos(34.70000, 32.40000, 2.0, 90, 5); t.lastT -= 40
t.onPos(34.70000, 32.40300, 2.0, 90, 5); t.lastT -= 40
t.onPos(34.70200, 32.40300, 2.0, 0, 5)
_ = t.onCatch("fish"); _ = t.onCatch("fish"); _ = t.onCatch("miss")
check("track has points, distance and catches before saving", t.pts.count == 3 && t.km > 0.4 && t.n == 2)
let data = try! JSONSerialization.data(withJSONObject: t.snapshot())
let back = (try! JSONSerialization.jsonObject(with: data)) as! JO
let u = Track()
check("a saved active trip is restored", u.restore(back))
check("restored: same id, start, catches, distance and points", u.active && u.tid == t.tid && u.start == t.start && u.n == 2 && abs(u.km - t.km) < 0.001 && u.pts.count == 3 && u.pts[2][0] == t.pts[2][0] && u.pts[2][2] == t.pts[2][2])
check("restored: start point and last fix are back", u.p0 != nil && abs(u.p0!.0 - 34.7) < 1e-6 && u.lastFix != nil && abs(u.lastFix!.1 - 32.403) < 1e-6)
u.lastT -= 40
u.onPos(34.70500, 32.40300, 2.0, 0, 5)
check("the restored trip keeps recording", u.pts.count == 4 && u.km > t.km)
let fin = u.finish(true)
check("the restored trip ends as one trip with the same id and all its points", fin != nil && (fin!["tid"] as? String) == t.tid && (fin!["n"] as? Int) == 2 && ((fin!["pts"] as? [[Any]])?.count ?? 0) == 4 && (fin!["ts"] as? Int) == t.start)
var old = back; old["start"] = nowS() - 40 * 3600
check("a trip left open for more than 36 hours is not resumed", !Track().restore(old))
var off = back; off["active"] = false
check("an ended trip is not resumed", !Track().restore(off) && !Track().restore(nil) && !Track().restore([:]))

// Μ10.01: χρώμα widget, Καλή από 56 (ήταν 70)
let wGreen: UInt32 = 0x3DDC97, wYellow: UInt32 = 0xFFD23A, wOrange: UInt32 = 0xFF8A50, wRed: UInt32 = 0xFF5A4E
check("widget colour: green from 56", Score.rgb(56) == wGreen && Score.rgb(100) == wGreen)
check("widget colour: yellow 50-55", Score.rgb(55) == wYellow && Score.rgb(50) == wYellow)
check("widget colour: orange below 50, red without a score", Score.rgb(49) == wOrange && Score.rgb(nil) == wRed)

// Μ10.12 (m-watch-honest): γιατί σήμερα δεν έχει Δείκτη
func tdH(_ f: (Int) -> Int, st: Int? = 1000, r: Int? = 410) -> JO { var o: JO = ["h": (0..<24).map(f)]; if let st = st { o["st"] = st }; if let r = r { o["r"] = r }; return o }
let allBad = tdH({ _ in -1 })
let dawnOk = tdH({ $0 == 7 ? 60 : -1 })
let nightOk = tdH({ $0 >= 19 ? 70 : -1 })
check("no score: yesterday's forecast is 'old' whatever the hours say", Day.why(allBad, false, 600) == Day.old && Day.why(nil, false, 600) == Day.old)
check("no score: over limits only while daylight hours remain and all are unsafe", Day.why(allBad, true, 600) == Day.over && Day.why(allBad, true, 0) == Day.over)
check("no score: a safe daylight hour still ahead is not 'over limits'", Day.why(dawnOk, true, 300) == Day.none && Day.why(dawnOk, true, 479) == Day.none)
check("no score: a safe hour that already passed does not count", Day.why(dawnOk, true, 480) == Day.over)
check("no score: safe hours after dark do not count as daylight", Day.why(nightOk, true, 600) == Day.over)
check("no score: night from sunset + 31 min, the dusk hour before it still counts", Day.why(allBad, true, 1030) == Day.over && Day.why(allBad, true, 1031) == Day.night && Day.why(allBad, true, 1439) == Day.night)
check("no score: dayOver keeps its old rule (now + 30 > sunset + 60)", !Day.isOver(allBad, 1030) && Day.isOver(allBad, 1031) && !Day.isOver(nil, 1400) && !Day.isOver(tdH({ _ in -1 }, st: nil), 1400))
check("no score: without data or without sunset there is no red", Day.why(nil, true, 600) == Day.none && Day.why(["st": 1000], true, 600) == Day.none && Day.why(tdH({ _ in 50 }, st: nil, r: nil), true, 600) == Day.none)
check("no score: without sunset all remaining hours count", Day.why(tdH({ _ in -1 }, st: nil, r: nil), true, 1380) == Day.over)
check("no score: hours missing from a short list are not invented", Day.why(["h": [-1, -1], "st": 1000, "r": 0], true, 600) == Day.none)
check("tomorrow is shown only with a score or when it is truly over limits (not for a closed season)", Day.tmr(true, nil) && Day.tmr(false, allBad) && !Day.tmr(false, nil) && !Day.tmr(false, tdH({ _ in 50 })) && !Day.tmr(false, dawnOk))
let t0 = 1798106400   // 24/12/2026 10:00 UTC
check("same day: local date decides, not UTC", Day.same(t0, t0 + 3600, 120) && !Day.same(t0, t0 + 12 * 3600, 120) && Day.same(t0, t0 + 12 * 3600, 0) && !Day.same(0, t0, 120))
check("same day: 23:50 and 00:10 local are different days", !Day.same(t0 + 11 * 3600 + 3000, t0 + 12 * 3600 + 600, 120) && Day.no(-1, 0) == -1 && Day.no(0, 0) == 0)
check("day score: a new field with a default keeps the old initialiser", DayScore(s: 72, w: "16-18", tomorrow: false, b: 3, v: 0.4, has: true).why == -1)
for k in ["NightNoScore", "TodayNoScore", "SafeNo1", "SafeNo2", "SafeNoShort"] { check("text \(k) exists in both languages", (S.en[k] ?? "").count > 3 && (S.el[k] ?? "").count > 3 && S.en[k] != S.el[k]) }

// Ε10.4 / Ε10.9 (m-watch-fishask): «Έναρξη εξόδου;» στο πρώτο ψάρι της μέρας χωρίς έξοδο
let a0 = 1798106400   // 24/12/2026 10:00 UTC = 12:00 Κύπρου
check("ask: first fish ever, and first fish of a new day", Ask.should(a0, 0, 0, 120) && Ask.should(a0, a0 - 86400, 0, 120))
check("ask: not again the same day", !Ask.should(a0 + 3600, a0, 0, 120) && !Ask.should(a0 + 12 * 3600, a0, 0, 120))
check("ask: the angler's day turns at 04:00 local, not at midnight", !Ask.should(a0 + 15 * 3600, a0, 0, 120) && Ask.should(a0 + 16 * 3600, a0, 0, 120) && Ask.day(a0, 120) != Ask.day(a0, -600))
check("ask: not within 30 min of a trip ending, yes after", !Ask.should(a0, 0, a0 - 1799, 120) && Ask.should(a0, 0, a0 - 1800, 120) && Ask.should(a0, 0, a0 + 50, 120))
check("hold: at most 8 s (6 s question + 2 s, the fish time is in whole seconds), and a clock set back does not hold a fish for ever", Ask.held(a0 + 8, a0) && Ask.held(a0 + 1, a0) && !Ask.held(a0, a0) && !Ask.held(a0 + 9, a0) && !Ask.held(a0 + 86400, a0) && !Ask.held(0, a0))
check("answer window: only inside 6 s of the press", Ask.open(1000, 1000) && Ask.open(6999, 1000) && !Ask.open(7000, 1000) && !Ask.open(999, 1000) && !Ask.open(5000, 0))
let fq: [Any] = [["k": "baro", "cid": "c1"], ["k": "fish", "cid": "c2", "hold": a0 + 6, "ts": a0], ["k": "fish", "cid": "c3", "ts": a0]]
let st1 = Ask.stamp(fq, "c2", "wt\(a0)")
check("stamp: the waiting fish gets the trip id and is released", js(st1?[1] as? JO, "trip") == "wt\(a0)" && (st1?[1] as? JO)?["hold"] == nil && st1?.count == 3 && js(st1?[0] as? JO, "k") == "baro")
let st2 = Ask.stamp(fq, "c2", nil)
check("stamp: release without a trip keeps the fish trip-less", st2 != nil && (st2?[1] as? JO)?["hold"] == nil && (st2?[1] as? JO)?["trip"] == nil)
check("stamp: a fish already sent or not waiting is never touched", Ask.stamp(fq, "c3", "x") == nil && Ask.stamp(fq, "zz", "x") == nil && Ask.stamp(fq, "c1", "x") == nil && Ask.stamp(st1 ?? [], "c2", "y") == nil)
let tp = nowS() - 100   // όχι σταθερή ώρα: η έναρξη στο μέλλον απορρίπτεται, άρα ο έλεγχος δεν πρέπει να εξαρτάται από το πότε τρέχει
let tk = Track(); tk.begin(tp)
check("trip from a fish starts at the press time and never in the future", tk.start == tp && tk.tid == "wt\(tp)" && tk.n == 0)
let tk2 = Track(); tk2.begin(nowS() + 999)
check("trip start in the future falls back to now", tk2.start <= nowS() && Track().start == 0)
for k in ["AskJoin", "AskElse"] { check("text \(k) exists in both languages", (S.en[k] ?? "").count > 3 && (S.el[k] ?? "").count > 3 && S.en[k] != S.el[k]) }

// Ε10.6 (m-watch-bestthr): το «καλύτερη ώρα σε λίγο» ακολουθεί το όριο του κινητού, αλλιώς 56
check("best: the phone threshold 50..62 is used as is", [50, 53, 56, 59, 62].allSatisfy { Best.thr($0) == $0 })
check("best: anything else means 56 (Good)", [0, -1, 49, 63, 70, 75, 100].allSatisfy { Best.thr($0) == 56 })
check("best keep: a new threshold replaces the stored one", Best.keep(53, 62) == 53 && Best.keep(62, 0) == 62)
check("best keep: 0 from the server clears it (phone has no threshold)", Best.keep(0, 62) == 0 && Best.thr(Best.keep(0, 62)) == 56)
check("best keep: missing or odd answer keeps what the watch knew", Best.keep(-1, 62) == 62 && Best.keep(49, 59) == 59 && Best.keep(70, 53) == 53 && Best.keep(-1, 0) == 0)
check("best: a score equal to the threshold alerts, one below does not", 59 >= Best.thr(59) && !(58 >= Best.thr(59)) && 56 >= Best.thr(0) && !(55 >= Best.thr(0)))
P.code = "AAAA2345"; P.setI("ath", 62); P.code = "aaaa-2345"
check("best: the same link code (any spelling) keeps the stored threshold", P.i("ath") == 62)
P.code = "BBBB2345"
check("best: another link code clears the stored threshold", P.i("ath") == nil)
P.setI("ath", 59); P.code = ""
check("best: unlink clears the stored threshold", P.i("ath") == nil)
/* Μ10.22 (m-watch-quiet): ώρες ησυχίας 23:00–07:00 για τις ειδοποιήσεις παρασκηνίου */
check("quiet hours: 22:59 no, 23:00 yes, 06:59 yes, 07:00 no", !Quiet.hours(22 * 60 + 59) && Quiet.hours(23 * 60) && Quiet.hours(0) && Quiet.hours(6 * 60 + 59) && !Quiet.hours(7 * 60) && !Quiet.hours(12 * 60))
do {
    var bad = 0, n = 0
    for m in [22 * 60 + 59, 23 * 60, 120, 270, 6 * 60 + 59, 7 * 60, 900] { for aq in [-1, 0, 1, 2, 7] { for awake in [false, true] { for best in [false, true] { for night in [false, true] {
        let inQ = m >= 1380 || m < 420, want = inQ && aq != 0 && !awake && !(best && night)
        if Quiet.mute(m, aq, awake, best, night) != want { bad += 1 }
        n += 1
    } } } } }
    check("quiet mute: all 280 combinations of time, phone switch, trip / anchor, alert kind, night toggle", bad == 0 && n == 280)
}
check("quiet: dawn best-time alert is silent by default, comes with the night toggle", Quiet.mute(270, 1, false, true, false) && !Quiet.mute(270, 1, false, true, true))
check("quiet: the night toggle does not open pressure alerts", Quiet.mute(270, 1, false, false, true))
check("quiet: switched off on the phone means no quiet hours", !Quiet.mute(120, 0, false, false, false))
check("quiet: unknown phone switch means quiet on", Quiet.mute(120, -1, false, false, false))
check("quiet: during a trip or anchor watch everything comes", !Quiet.mute(120, 1, true, false, false))
check("quiet keep: 0 / 1 replace, anything else keeps what the watch knew", Quiet.keep(0, 1) == 0 && Quiet.keep(1, 0) == 1 && Quiet.keep(-1, 0) == 0 && Quiet.keep(-1, -1) == -1 && Quiet.keep(2, 1) == 1)
P.code = "AAAA2345"; P.setI("aq", 0); P.code = "aaaa-2345"
check("quiet: the same link code keeps the stored phone switch", P.i("aq") == 0)
P.code = "BBBB2345"
check("quiet: another link code clears the stored phone switch", P.i("aq") == nil)
P.setI("aq", 0); P.code = ""
check("quiet: unlink clears the stored phone switch", P.i("aq") == nil)
check("quiet: the night toggle is off by default", !P.b("bestNight"))
check("text SetBestN", S.en["SetBestN"] == "Also at night (23–07)" && S.el["SetBestN"] == "Και τη νύχτα (23–07)")
check("text SetBest no longer promises 30 minutes", !(S.en["SetBest"] ?? "30").contains("30") && !(S.el["SetBest"] ?? "30").contains("30"))

print(fails == 0 ? "watch logic: all ok" : "watch logic: \(fails) FAILED")
exit(fails == 0 ? 0 : 1)
