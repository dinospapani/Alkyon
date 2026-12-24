// Alkyon για Wear OS: αποθήκευση, κείμενα, server, γεωμετρία, διαδρομή εξόδου και ουρά αποστολής.
// Ίδια λογική με την εφαρμογή Garmin (AlkSender.mc, AlkTrip.mc, ρυθμίσεις properties.xml).
package com.alkyonfishing.app.wear

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

const val BC_URL = "https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/watch"
const val BC_KEY = "sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA"
const val DEV = "wearos"

fun nowS(): Long = System.currentTimeMillis() / 1000

/* ---------- κείμενα (ελληνικά αν το ρολόι είναι στα ελληνικά) ---------- */
object L {
    val el: Boolean get() = Locale.getDefault().language == "el"
    fun t(k: String, vararg a: Any?): String {
        var s = (if (el) S.EL[k] else S.EN[k]) ?: S.EN[k] ?: k
        a.forEachIndexed { i, v -> s = s.replace("$" + (i + 1) + "$", v?.toString() ?: "") }
        return s.replace("|", "\n")
    }
    /** κεφαλαία χωρίς τόνους (όπως οι τίτλοι στο Garmin) */
    fun up(s: String): String {
        val m = mapOf('ά' to 'α', 'έ' to 'ε', 'ή' to 'η', 'ί' to 'ι', 'ό' to 'ο', 'ύ' to 'υ', 'ώ' to 'ω', 'ϊ' to 'ι', 'ϋ' to 'υ', 'ΐ' to 'ι', 'ΰ' to 'υ')
        return s.map { m[it] ?: it }.joinToString("").uppercase(Locale.ROOT)
    }
    fun f1(x: Double): String = String.format(if (el) Locale("el") else Locale.US, "%.1f", x)
    fun f2(x: Double): String = String.format(if (el) Locale("el") else Locale.US, "%.2f", x)
    fun f0(x: Double): String = String.format(Locale.US, "%.0f", x)
}

/* ---------- αποθήκευση: ρυθμίσεις (ίδια ονόματα με το Garmin) και κατάσταση ---------- */
object P {
    lateinit var sp: SharedPreferences
    fun init(c: Context) { if (!::sp.isInitialized) sp = c.applicationContext.getSharedPreferences("alk", Context.MODE_PRIVATE) }

    private val DEF_B = mapOf("turnAlert" to true, "pressAlert" to true, "nightRed" to true, "bestAlert" to true, "keysL" to true, "health" to true)
    private val DEF_D = mapOf("pressThr" to 2.0, "homeLat" to 34.75, "homeLon" to 32.42, "anchorM" to 40.0, "boatKn" to 15.0,
        "trollMin" to 2.5, "trollMax" to 3.5, "trollLine" to 40.0, "leadFa" to 1.0, "clrFa" to 1.0)

    fun b(k: String): Boolean = sp.getBoolean(k, DEF_B[k] ?: false)
    fun setB(k: String, v: Boolean) = sp.edit().putBoolean(k, v).apply()
    fun d(k: String): Double = if (sp.contains(k)) java.lang.Double.longBitsToDouble(sp.getLong(k, 0)) else (DEF_D[k] ?: 0.0)
    fun dn(k: String): Double? = if (sp.contains(k)) java.lang.Double.longBitsToDouble(sp.getLong(k, 0)) else null
    fun setD(k: String, v: Double?) { if (v == null) sp.edit().remove(k).apply() else sp.edit().putLong(k, java.lang.Double.doubleToRawLongBits(v)).apply() }
    fun s(k: String): String = sp.getString(k, "") ?: ""
    fun setS(k: String, v: String?) { if (v == null) sp.edit().remove(k).apply() else sp.edit().putString(k, v).apply() }
    fun i(k: String): Int? = if (sp.contains(k)) sp.getInt(k, 0) else null
    fun setI(k: String, v: Int?) { if (v == null) sp.edit().remove(k).apply() else sp.edit().putInt(k, v).apply() }
    fun obj(k: String): JSONObject? = try { sp.getString(k, null)?.let { JSONObject(it) } } catch (e: Exception) { null }
    fun arr(k: String): JSONArray = try { sp.getString(k, null)?.let { JSONArray(it) } ?: JSONArray() } catch (e: Exception) { JSONArray() }
    fun put(k: String, v: Any?) { if (v == null) sp.edit().remove(k).apply() else sp.edit().putString(k, v.toString()).apply() }

    /** κωδικός σύνδεσης (από το κινητό ή γραμμένος στο ρολόι) */
    var code: String
        get() = s("code").uppercase(Locale.ROOT).replace(Regex("[^A-Z0-9]"), "")
        set(v) { val c = v.uppercase(Locale.ROOT).replace(Regex("[^A-Z0-9]"), "")
            if (c != code) setI("aq", null)    // m-watch-quiet: ούτε ο διακόπτης ησυχίας του προηγούμενου λογαριασμού
            if (c != code) setI("ath", null)   // m-watch-bestthr: άλλος κωδικός ή αποσύνδεση → το όριο του προηγούμενου λογαριασμού δεν μένει
            setS("code", c) }
    fun linked() = code.length >= 6
}

/* ---------- server (Supabase function «watch»: ίδια με του Garmin) ---------- */
object Api {
    private fun enc(s: String) = URLEncoder.encode(s, "UTF-8")
    fun get(q: Map<String, String>, timeout: Int = 20000): JSONObject? = try {
        val u = URL(BC_URL + "?" + (q + ("apikey" to BC_KEY)).entries.joinToString("&") { enc(it.key) + "=" + enc(it.value) })
        val c = u.openConnection() as HttpURLConnection
        c.connectTimeout = timeout; c.readTimeout = timeout
        c.setRequestProperty("apikey", BC_KEY)
        val ok = c.responseCode == 200
        val t = (if (ok) c.inputStream else c.errorStream)?.bufferedReader()?.readText() ?: ""
        c.disconnect()
        if (ok) JSONObject(t) else null
    } catch (e: Exception) { null }

    /** POST: επιστρέφει τον κωδικό HTTP (0 = χωρίς δίκτυο) */
    fun post(body: JSONObject): Int = try {
        val c = URL("$BC_URL?apikey=$BC_KEY").openConnection() as HttpURLConnection
        c.requestMethod = "POST"; c.doOutput = true
        c.connectTimeout = 20000; c.readTimeout = 20000
        c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("apikey", BC_KEY)
        c.outputStream.use { it.write(body.toString().toByteArray()) }
        val code = c.responseCode
        try { (if (code < 400) c.inputStream else c.errorStream)?.close() } catch (e: Exception) {}
        c.disconnect(); code
    } catch (e: Exception) { 0 }

    fun forecast(lat: Double, lon: Double, bg: Boolean = false, pk: String? = null, pa: Double? = null): JSONObject? {
        val q = mutableMapOf("lat" to String.format(Locale.US, "%.2f", lat), "lon" to String.format(Locale.US, "%.2f", lon), "lang" to if (L.el) "el" else "en")
        if (bg) q["bg"] = "1"
        if (P.linked()) q["code"] = P.code   // watch-pos-f: και στο παρασκήνιο, ώστε ο server να βρει τη θέση του κινητού σου
        if (pk != null) q["pk"] = pk; if (pa != null) q["pa"] = pa.toLong().toString()
        return get(q)?.takeIf { it.has("ok") }
    }
    /* watch-parity 1.14.210 (Κ1.24, όπως το Garmin): ελαφρύ ρώτημα σε έξοδο κάθε ~60″ — μόνο pt/pe/lw/ua, χωρίς πρόγνωση */
    fun lite(): JSONObject? = if (!P.linked()) null else get(mapOf("code" to P.code, "lite" to "1", "dev" to "wearos"), 12000)?.takeIf { it.has("ok") }
    /* watch-parity: πίεση του ρολογιού (σημεία [ts δευτ., hPa]) → server kind 'baro' → εγγραφή wbaro, που διαβάζει το κινητό */
    fun baro(pts: JSONArray, lat: Double?, lon: Double?): Boolean {
        if (!P.linked() || pts.length() == 0) return false
        val b = JSONObject().put("code", P.code).put("kind", "baro").put("pts", pts).put("alt", 0).put("dev", "wearos").put("raw", 1)   /* watch-baro-a: στέλνεται μόνο σε έξοδο */
        if (lat != null && lon != null) { b.put("lat", lat); b.put("lon", lon) }
        return post(b) == 200
    }
    fun grid(lat: Double, lon: Double): JSONObject? {
        val q = mutableMapOf("grid" to "1", "lat" to String.format(Locale.US, "%.4f", lat), "lon" to String.format(Locale.US, "%.4f", lon))
        if (P.linked()) q["code"] = P.code
        return get(q, 25000)?.takeIf { it.has("ok") && it.has("d") }
    }
}

/* ---------- γεωμετρία ---------- */
/* ---------- Μ10.12 (m-watch-honest): γιατί σήμερα δεν έχει Δείκτη. Ένας κανόνας για σελίδες, πλακίδιο και complication (ίδιος στο Shared.swift) ---------- */
object Day {
    const val OLD = 0      // η πρόγνωση δεν είναι σημερινή → «–»
    const val NIGHT = 1    // η μέρα τελείωσε (δύση + 30′, όπως το dayOver)
    const val OVER = 2     // μένουν ώρες με φως και είναι ΟΛΕΣ εκτός ορίων: μόνο εδώ κόκκινο
    const val NONE = 3     // κάθε άλλη περίπτωση (κλειστή περίοδος, χωρίς δεδομένα, χωρίς ώρα φωτός)
    fun no(s: Long, tzMin: Int): Long = Math.floorDiv(s + tzMin * 60L, 86400L)
    fun same(got: Long, now: Long, tzMin: Int): Boolean = got > 0 && no(got, tzMin) == no(now, tzMin)
    fun over(td: JSONObject?, nowMin: Int): Boolean { if (td == null || td.isNull("st")) return false; return nowMin + 30 > td.optInt("st") + 60 }
    fun why(td: JSONObject?, fresh: Boolean, nowMin: Int): Int {
        if (!fresh) return OLD
        if (td == null) return NONE
        if (over(td, nowMin)) return NIGHT
        val h = td.optJSONArray("h") ?: return NONE
        val end = if (td.isNull("st")) 1440 else td.optInt("st") + 30
        val rise = if (td.isNull("r")) 0 else td.optInt("r")
        var n = 0
        for (hr in nowMin / 60 until minOf(24, h.length())) {
            if (hr * 60 >= end || (hr + 1) * 60 <= rise) continue
            if (h.optInt(hr, -1) >= 0) return NONE
            n++
        }
        return if (n > 0) OVER else NONE
    }
    /** δείχνουμε το αύριο μόνο αν έχει βαθμό ή αν είναι αλήθεια εκτός ορίων (όχι π.χ. σε κλειστή περίοδο: εκεί μένει το σήμερα με τον λόγο του) */
    fun tmr(has: Boolean, t2: JSONObject?): Boolean = has || why(t2, true, 0) == OVER
}

object Geo {
    /** km (haversine) */
    fun dist(a1: Double, o1: Double, a2: Double, o2: Double): Double {
        val r = Math.PI / 180
        val x = sin((a2 - a1) * r / 2) * sin((a2 - a1) * r / 2) + cos(a1 * r) * cos(a2 * r) * sin((o2 - o1) * r / 2) * sin((o2 - o1) * r / 2)
        return 2 * 6371.0 * asin(sqrt(x))
    }
    fun bearing(a1: Double, o1: Double, a2: Double, o2: Double): Double {
        val r = Math.PI / 180
        val y = sin((o2 - o1) * r) * cos(a2 * r)
        val x = cos(a1 * r) * sin(a2 * r) - sin(a1 * r) * cos(a2 * r) * cos((o2 - o1) * r)
        val b = Math.toDegrees(atan2(y, x)); return if (b < 0) b + 360 else b
    }
    /** σημείο m μέτρα από (lat, lon) προς την πορεία hd */
    fun fwd(lat: Double, lon: Double, hd: Double, m: Double): DoubleArray {
        val r = Math.toRadians(hd)
        return doubleArrayOf(lat + m * cos(r) / 111320.0, lon + m * sin(r) / (111320.0 * cos(Math.toRadians(lat))))
    }
    fun distTxt(m: Double): String = if (m < 1000) "${m.toInt()} m" else (if (m < 10000) L.f1(m / 1000) else L.f0(m / 1000)) + " km"
    fun hms(sx: Long): String { val s = if (sx < 0) 0 else sx; return "${s / 3600}:" + String.format(Locale.US, "%02d", (s % 3600) / 60) }
    fun minHm(m: Int): String { val x = ((m % 1440) + 1440) % 1440; return String.format(Locale.US, "%02d:%02d", x / 60 % 24, x % 60) }
    fun tsHm(ts: Long): String { val c = java.util.Calendar.getInstance(); c.timeInMillis = ts * 1000; return String.format(Locale.US, "%02d:%02d", c.get(java.util.Calendar.HOUR_OF_DAY), c.get(java.util.Calendar.MINUTE)) }
    fun nowMin(): Int { val c = java.util.Calendar.getInstance(); return c.get(java.util.Calendar.HOUR_OF_DAY) * 60 + c.get(java.util.Calendar.MINUTE) }
    fun tzMin(): Int = java.util.TimeZone.getDefault().getOffset(System.currentTimeMillis()) / 60000
    fun r5(x: Double) = Math.round(x * 1e5) / 1e5
}

/* ---------- διαδρομή της εξόδου (AlkTrip.mc 1.5.1): σημείο στη στροφή, κάθε ~200 m ή κάθε 30″ σε κίνηση ---------- */
class Track {
    var active = false
    var tid = ""
    var start = 0L
    var n = 0
    var pts = ArrayList<DoubleArray>()   // [lat, lon, ts]
    var lastT = 0L
    var km = 0.0
    var spd: Double? = null
    var fixAt = 0L
    var p0: DoubleArray? = null
    var lastFix: DoubleArray? = null
    var lastHd: Double? = null

    fun begin(at: Long = 0L) {   // fishask: at = ώρα του ψαριού που ξεκίνησε την έξοδο (ποτέ στο μέλλον)
        active = true; start = if (at in 1..nowS()) at else nowS(); tid = "wt$start"; n = 0; pts.clear(); lastT = 0; km = 0.0; spd = null; fixAt = 0; p0 = null; lastFix = null; lastHd = null
    }
    /* trip-one (1/12/2026, όπως το Garmin 1.12.27): η καταγραφή του ρολογιού μπαίνει στην ενεργή έξοδο του κινητού (ίδιος κωδικός και ώρα έναρξης) */
    fun join(id: String, s: Long) { begin(); tid = id; if (s in 1..nowS()) start = s }
    fun onPos(lat: Double, lon: Double, speedMs: Float?, headingDeg: Float?, accM: Float?) {
        val t = nowS(); fixAt = t
        if (speedMs != null) spd = speedMs * 1.94384
        if (lat == 0.0 && lon == 0.0) return
        if (accM != null && accM > 80) return
        if (p0 == null) p0 = doubleArrayOf(lat, lon)
        val lf = lastFix
        if (lf == null) lastFix = doubleArrayOf(lat, lon)
        else { val step = Geo.dist(lf[0], lf[1], lat, lon); if (step >= 0.008) { km += step; lastFix = doubleArrayOf(lat, lon) } }
        val hd = if (headingDeg != null && speedMs != null && speedMs > 1.0f) headingDeg.toDouble() else null
        if (pts.isEmpty()) { add(lat, lon, t, hd); return }
        val last = pts[pts.size - 1]
        val dt = t - lastT
        if (dt < 2) return
        val dm = Geo.dist(last[0], last[1], lat, lon) * 1000
        if (dm < 15) return
        var turn = 0.0
        val lh = lastHd
        if (hd != null && lh != null) { turn = abs(hd - lh); if (turn > 180) turn = 360 - turn }
        if (turn >= 20 || dm >= 200 || dt >= 30) add(lat, lon, t, hd)
    }
    private fun add(lat: Double, lon: Double, t: Long, hd: Double?) {
        lastT = t; if (hd != null) lastHd = hd
        pts.add(doubleArrayOf(Geo.r5(lat), Geo.r5(lon), t.toDouble()))
        if (pts.size > 500) pts = simplify(pts, 350)
    }
    fun hasFix() = active && nowS() - fixAt < 30
    fun secs() = if (active) nowS() - start else 0L
    fun onCatch(kind: String): String? { if (!active) return null; if (kind == "fish") n += 1; return tid }

    fun finish(save: Boolean): JSONObject? {
        if (!active) return null
        active = false
        val p = simplify(pts, 250); pts = ArrayList()
        if (!save) return null
        val a = JSONArray(); p.forEach { a.put(JSONArray().put(it[0]).put(it[1]).put(it[2].toLong())) }
        return JSONObject().put("k", "trip").put("ts", start).put("te", nowS()).put("tz", Geo.tzMin()).put("tid", tid).put("n", n).put("pts", a)
    }

    /* Douglas–Peucker που κρατά τις στροφές */
    companion object {
        fun simplify(a: ArrayList<DoubleArray>, maxN: Int): ArrayList<DoubleArray> {
            if (a.size <= maxN) return a
            var eps = 8.0; var out = a
            while (out.size > maxN && eps < 5000) { out = dp(a, eps); eps *= 2 }
            if (out.size > maxN) { val o = ArrayList<DoubleArray>(); var i = 0; while (i < out.size) { o.add(out[i]); i += 2 }; if (out.size % 2 == 0) o.add(out.last()); out = o }
            return out
        }
        private fun dp(a: ArrayList<DoubleArray>, eps: Double): ArrayList<DoubleArray> {
            val n0 = a.size; val keep = BooleanArray(n0); keep[0] = true; keep[n0 - 1] = true
            val st = ArrayList<IntArray>(); st.add(intArrayOf(0, n0 - 1))
            val c = cos(a[0][0] * Math.PI / 180)
            while (st.isNotEmpty()) {
                val s = st.removeAt(st.size - 1); val i0 = s[0]; val i1 = s[1]
                if (i1 <= i0 + 1) continue
                val ax = a[i0][1] * c * 111320; val ay = a[i0][0] * 110540; val bx = a[i1][1] * c * 111320; val by = a[i1][0] * 110540
                val vx = bx - ax; val vy = by - ay; val len = sqrt(vx * vx + vy * vy)
                var best = -1.0; var bi = -1
                for (k in i0 + 1 until i1) {
                    val px = a[k][1] * c * 111320 - ax; val py = a[k][0] * 110540 - ay
                    val dd = if (len > 0.5) abs((vx * py - vy * px) / len) else sqrt(px * px + py * py)
                    if (dd > best) { best = dd; bi = k }
                }
                if (best > eps && bi > 0) { keep[bi] = true; st.add(intArrayOf(i0, bi)); st.add(intArrayOf(bi, i1)) }
            }
            val out = ArrayList<DoubleArray>(); for (m in 0 until n0) if (keep[m]) out.add(a[m]); return out
        }
    }
}

/* ---------- Μ10.22 (m-watch-quiet): ώρες ησυχίας 23:00–07:00 για τις τρεις ειδοποιήσεις παρασκηνίου (ίδιος κανόνας στο Shared.swift) ---------- */
object Quiet {
    /** λεπτό της μέρας (0..1439, ώρα του ρολογιού) μέσα στο 23:00–07:00 */
    fun hours(m: Int): Boolean = m >= 1380 || m < 420
    /** τι κρατά το ρολόι για τον διακόπτη του κινητού: 0 = ησυχία κλειστή, 1 = ανοιχτή· οτιδήποτε άλλο (δεν ήρθε, σφάλμα) → το παλιό */
    fun keep(got: Int, old: Int): Int = if (got == 0 || got == 1) got else old
    /** σιγεί τώρα; aq 0 = ο χρήστης έκλεισε την ησυχία στο κινητό (κάθε άλλη τιμή, και το άγνωστο, = ανοιχτή)· awake = το ρολόι είναι σε έξοδο ή επιτηρεί άγκυρα·
        best + night = η «καλύτερη ώρα» με ανοιχτό τον διακόπτη «Και τη νύχτα» */
    fun mute(m: Int, aq: Int, awake: Boolean, best: Boolean, night: Boolean): Boolean = hours(m) && aq != 0 && !awake && !(best && night)
}

/* ---------- Ε10.6 (m-watch-bestthr): από ποιον Δείκτη δονεί το «καλύτερη ώρα σε λίγο» (ίδιος κανόνας στο Shared.swift) ---------- */
object Best {
    /** το όριο που διάλεξε ο χρήστης στο κινητό (50..62), αλλιώς 56 = «Καλή» */
    fun thr(a: Int): Int = if (a >= 50 && a <= 62) a else 56
    /** τι κρατά το ρολόι: νέο όριο 50..62 → αυτό· 0 = «το κινητό δεν έχει όριο» → 0· οτιδήποτε άλλο (δεν ήρθε, σφάλμα) → το παλιό */
    fun keep(got: Int, old: Int): Int = if (got >= 50 && got <= 62) got else if (got == 0) 0 else old
}

/* ---------- Ε10.4 / Ε10.9 (m-watch-fishask): ψάρι από το μενού χωρίς έξοδο → «Έναρξη εξόδου;» για 6″ (ίδιος κανόνας στο Core.swift) ---------- */
object Ask {
    const val WAIT = 6L
    /** η μέρα του ψαρά αλλάζει στις 04:00 τοπική ώρα */
    fun day(s: Long, tzMin: Int): Long = Math.floorDiv(s + tzMin * 60L - 14400L, 86400L)
    /** ρωτάμε μόνο στο πρώτο ψάρι της μέρας, και όχι μέσα σε 30′ από το τέλος μιας εξόδου */
    fun should(now: Long, lastAsk: Long, lastEnd: Long, tzMin: Int): Boolean = (lastAsk <= 0 || day(lastAsk, tzMin) != day(now, tzMin)) && (lastEnd <= 0 || now < lastEnd || now - lastEnd >= 1800)
    /** το ψάρι περιμένει στην ουρά ως τη στιγμή hold (= ώρα ψαριού + 8″: δύο δευτερόλεπτα πάνω από την ερώτηση, γιατί η ώρα του ψαριού
        είναι σε ολόκληρα δευτερόλεπτα)· ρολόι που πήδηξε πίσω δεν το κρατά για πάντα */
    fun held(hold: Long, now: Long): Boolean = hold > now && hold - now <= WAIT + 2
    /** η απάντηση μετρά μόνο μέσα στα 6″ από το πάτημα (σύγκριση ώρας σε ms, όχι χρονοδιακόπτης) */
    fun open(nowMs: Long, atMs: Long): Boolean = atMs > 0 && nowMs >= atMs && nowMs - atMs < WAIT * 1000
    /** γράφει τον κωδικό εξόδου στο ψάρι που περιμένει (με το cid του) και το ελευθερώνει· false αν έχει ήδη φύγει */
    fun stamp(q: JSONArray, cid: String, trip: String?): Boolean {
        for (i in 0 until q.length()) {
            val o = q.optJSONObject(i) ?: continue
            if (o.optString("cid") != cid || o.optString("k") != "fish") continue
            if (!o.has("hold")) return false
            o.remove("hold"); if (trip != null) o.put("trip", trip)
            return true
        }
        return false
    }
}

/* ---------- ουρά αποστολής (Storage «q» του Garmin): χωρίς δίκτυο μένει και στέλνεται αργότερα ---------- */
object Sender {
    @Volatile private var busy = false
    @Volatile private var again = false
    fun size(): Int = P.arr("q").length()
    @Synchronized fun add(item: JSONObject) {
        val q = P.arr("q"); q.put(item)
        val out = if (q.length() > 80) JSONArray().also { for (i in q.length() - 80 until q.length()) it.put(q.get(i)) } else q
        P.put("q", out)
    }
    /** fishask: κωδικός εξόδου στο ψάρι που περιμένει (trip) ή απλή απελευθέρωση (null) */
    @Synchronized fun stamp(cid: String, trip: String?): Boolean { val q = P.arr("q"); val ok = Ask.stamp(q, cid, trip); if (ok) P.put("q", q); return ok }
    @Synchronized private fun drop1() { val q = P.arr("q"); val o = JSONArray(); for (i in 1 until q.length()) o.put(q.get(i)); P.put("q", o) }

    /** στέλνει όσα περιμένουν (σε νήμα): cb(true) εστάλη, cb(null) λάθος κωδικός, cb(false) χωρίς δίκτυο */
    fun flush(cb: ((Boolean?) -> Unit)? = null) {
        if (busy) { again = true; return }   // fishask: ό,τι ελευθερώθηκε όσο έτρεχε η αποστολή φεύγει αμέσως μετά
        if (!P.linked() || size() == 0) return
        busy = true; again = false
        Thread {
            var res: Boolean? = true
            try {
                while (true) {
                    val q = P.arr("q"); if (q.length() == 0) break
                    val it = q.getJSONObject(0)
                    if (Ask.held(it.optLong("hold", 0L), nowS())) break   // fishask: το ψάρι περιμένει την απάντηση (έως 6″)· η σειρά της ουράς δεν αλλάζει
                    val body = JSONObject().put("code", P.code).put("dev", DEV)
                    val keys = it.keys()
                    while (keys.hasNext()) { val k = keys.next(); if (k == "hold") continue; if (k == "k") body.put("kind", it.get(k)) else body.put(k, it.get(k)) }
                    val c = Api.post(body)
                    if (c == 200) { drop1(); continue }
                    if (c in 400..499 && c != 403 && c != 408 && c != 429) { drop1(); continue }   // χαλασμένο στοιχείο: να μη μπλοκάρει την ουρά
                    res = if (c == 403) null else false
                    break
                }
            } finally { busy = false }
            cb?.invoke(res)
            if (again && res == true) flush()
        }.start()
    }
}
