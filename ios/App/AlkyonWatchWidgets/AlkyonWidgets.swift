// Alkyon για Apple Watch: complications στο watch face και κάρτα στο Smart Stack (σαν το glance του Garmin):
// ο βαθμός της ημέρας, η καλύτερη ώρα, άνεμος και κύμα. Τα δεδομένα έρχονται από την εφαρμογή (App Group).
import SwiftUI
import WidgetKit

struct AlkEntry: TimelineEntry { let date: Date; let d: DayScore }

struct AlkProvider: TimelineProvider {
    func placeholder(in context: Context) -> AlkEntry { AlkEntry(date: Date(), d: DayScore(s: 72, w: "16-18", tomorrow: false, b: 3, v: 0.4, has: true)) }
    func getSnapshot(in context: Context, completion: @escaping (AlkEntry) -> Void) { completion(context.isPreview ? placeholder(in: context) : AlkEntry(date: Date(), d: Score.today())) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<AlkEntry>) -> Void) {
        let now = Date(); var es = [AlkEntry(date: now, d: Score.today(at: now))]
        /* Μ10.12: δεύτερη εγγραφή στη δύση + 31′, για να φύγει ο σημερινός βαθμός και χωρίς νέα ανανέωση */
        let fc = P.obj("fc")
        if Day.same(ji(fc, "got") ?? 0, si(now.timeIntervalSince1970), Day.tz(now)), let st = ji(jo(fc, "td"), "st") {
            let m = st + 31 - Day.mins(now)
            if m > 0 && m < 1440 { let t = now.addingTimeInterval(Double(m) * 60); es.append(AlkEntry(date: t, d: Score.today(at: t))) }
        }
        completion(Timeline(entries: es, policy: .after(now.addingTimeInterval(30 * 60))))
    }
}

private func col(_ s: Int?) -> Color { let h = Score.rgb(s); return Color(red: Double((h >> 16) & 0xFF) / 255, green: Double((h >> 8) & 0xFF) / 255, blue: Double(h & 0xFF) / 255) }
/* Μ10.12: κόκκινο μόνο όταν είναι αλήθεια «πάνω από τα όρια» (αύριο χωρίς βαθμό, ή σήμερα με όλες τις ώρες φωτός εκτός ορίων) */
private func wRed(_ d: DayScore) -> Bool { d.s == nil && (d.tomorrow || d.why == Day.over) }
private func wTint(_ d: DayScore) -> Color { d.s == nil && !wRed(d) ? .gray : col(d.s) }
private func wNoTxt(_ d: DayScore) -> String { wRed(d) ? L.t("Unsafe") : d.why == Day.night ? L.t("NightNoScore") : L.t("TodayNoScore") }
private let GOLD = Color(red: 0.965, green: 0.718, blue: 0.267)

struct AlkWidgetView: View {
    @Environment(\.widgetFamily) var family
    var e: AlkEntry
    var body: some View {
        let d = e.d, st = d.s.map { "\($0)" } ?? "–"
        /* Μ10.12: στις μικρές θέσεις (κύκλος, γωνία) δεν χωρά ετικέτα «ΑΥΡΙΟ», άρα ο βαθμός του αύριο δεν δείχνεται εκεί ως σημερινός */
        let sm = d.tomorrow ? "–" : st, sv = d.tomorrow ? 0.0 : Double(d.s ?? 0), sc: Color = d.tomorrow ? .gray : wTint(d)
        switch family {
        case .accessoryCircular:
            Gauge(value: sv, in: 0...100) { Text("ALK") } currentValueLabel: { Text(sm).font(.system(size: 18, weight: .semibold, design: .rounded)) }
                .gaugeStyle(.accessoryCircular).tint(sc)
        case .accessoryCorner:
            Text(sm).font(.system(size: 20, weight: .semibold, design: .rounded)).foregroundColor(sc)
                .widgetLabel { Gauge(value: sv, in: 0...100) { Text("ALK") }.tint(sc) }
        case .accessoryInline:
            Text("Alkyon " + (d.tomorrow ? L.up(L.t("TmrU")) + " " : "") + st + (d.w.isEmpty ? "" : " · \(d.w)"))
        default:
            HStack(spacing: 8) {
                Gauge(value: Double(d.s ?? 0), in: 0...100) { Text("") } currentValueLabel: { Text(st).font(.system(size: 16, weight: .semibold, design: .rounded)) }
                    .gaugeStyle(.accessoryCircular).tint(wTint(d))
                VStack(alignment: .leading, spacing: 1) {
                    Text(d.tomorrow ? L.up(L.t("TmrU")) : "ALKYON").font(.system(size: 12, weight: .semibold, design: .rounded)).foregroundColor(GOLD)
                    if !d.has { Text(L.t("GlanceOpen")).font(.system(size: 12)) }
                    else if d.s == nil { Text(wNoTxt(d)).font(.system(size: 13)).foregroundColor(wRed(d) ? col(nil) : .secondary).lineLimit(1).minimumScaleFactor(0.7) }
                    else if !d.w.isEmpty { Text(L.up(L.t("BestHourU")) + " " + d.w).font(.system(size: 13, weight: .medium)).foregroundColor(col(d.s)) }
                    if let b = d.b { Text("\(b) Bft" + (d.v.map { " · " + L.f1($0) + " m" } ?? "")).font(.system(size: 12)).foregroundColor(.secondary) }
                }
                Spacer(minLength: 0)
            }
        }
    }
}

struct AlkyonScoreWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "AlkyonScore", provider: AlkProvider()) { e in
            AlkWidgetView(e: e).containerBackground(for: .widget) { Color.black }
        }
        .configurationDisplayName("Alkyon")
        .description(L.t("CxLong"))
        .supportedFamilies([.accessoryCircular, .accessoryCorner, .accessoryInline, .accessoryRectangular])
    }
}

@main
struct AlkyonWidgets: WidgetBundle {
    var body: some Widget { AlkyonScoreWidget() }
}
