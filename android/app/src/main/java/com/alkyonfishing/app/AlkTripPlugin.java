package com.alkyonfishing.app;

/* Alkyon 1.14.83 (P0.7) · έλεγχος του GPS εξόδου με σβηστή οθόνη (AlkTripService).
   JS: Capacitor.registerPlugin('AlkTrip')
     start({id, key, url, apikey, interval, title, text}) → {ok}   (μόνο αν υπάρχει άδεια θέσης· αλλιώς {ok:false, err:'perm'})
     stop() → {ok}
     fixes({since}) → {fixes:[[lat, lon, t, acc], …]}  σημεία που κατέγραψε η υπηρεσία μετά το since (ms)
     status() → {running}
   lock-actions (29/11/2026, θέλει έγκριση):
     label({fish, change, text}) → κουμπιά της μόνιμης ειδοποίησης («🐟 Ψάρι», «Άλλαξα → ροζ») και κείμενο («Στο νερό: …»)· κενά = χωρίς κουμπιά
     actions({clear}) → {acts:[[act, t, lat, lon], …]} τα πατήματα από την οθόνη κλειδώματος (clear: σβήνει την ουρά)
     event «tripAction» {act, t} όσο τρέχει η εφαρμογή
   map-pin (2/12/2026): appSettings() → {ok} ανοίγει τις ρυθμίσεις της εφαρμογής στο σύστημα (άδεια θέσης μετά από άρνηση) */

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.Settings;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

@CapacitorPlugin(name = "AlkTrip")
public class AlkTripPlugin extends Plugin {
    private static AlkTripPlugin inst;
    @Override public void load() { inst = this; }
    static void emit(String act, long t) { AlkTripPlugin p = inst; if (p == null) return; JSObject o = new JSObject(); o.put("act", act); o.put("t", t); try { p.notifyListeners("tripAction", o, true); } catch (Exception e) { } }

    /* map-pin (2/12/2026): «Άνοιγμα ρυθμίσεων» από το φύλλο «Η θέση σου είναι κλειστή» */
    @PluginMethod
    public void appSettings(PluginCall call) {
        try {
            Intent it = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(it);
            JSObject o = new JSObject(); o.put("ok", true); call.resolve(o);
        } catch (Exception e) {
            JSObject o = new JSObject(); o.put("ok", false); call.resolve(o);
        }
    }

    @PluginMethod
    public void label(PluginCall call) {
        Context c = getContext();
        c.getSharedPreferences(AlkTripService.PREFS, Context.MODE_PRIVATE).edit()
            .putString("aFish", call.getString("fish", "")).putString("aChange", call.getString("change", ""))
            .putString("text", call.getString("text", "")).apply();
        AlkTripService.refresh(c);
        JSObject r = new JSObject(); r.put("ok", true); call.resolve(r);
    }

    @PluginMethod
    public void actions(PluginCall call) {
        SharedPreferences p = getContext().getSharedPreferences(AlkTripService.PREFS, Context.MODE_PRIVATE);
        JSArray out = new JSArray();
        try { JSONArray a = new JSONArray(p.getString("acts", "[]")); for (int i = 0; i < a.length(); i++) out.put(a.getJSONArray(i)); } catch (Exception e) { }
        if (Boolean.TRUE.equals(call.getBoolean("clear", false))) p.edit().putString("acts", "[]").apply();
        JSObject r = new JSObject(); r.put("acts", out); call.resolve(r);
    }

    private boolean hasLoc() {
        Context c = getContext();
        return ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(c, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @PluginMethod
    public void start(PluginCall call) {
        String id = call.getString("id", ""), key = call.getString("key", "");
        if (id.isEmpty() || key.isEmpty()) { call.reject("args"); return; }
        if (!hasLoc()) { JSObject r = new JSObject(); r.put("ok", false); r.put("err", "perm"); call.resolve(r); return; }
        Context c = getContext();
        SharedPreferences p = c.getSharedPreferences(AlkTripService.PREFS, Context.MODE_PRIVATE);
        String prev = p.getString("id", "");
        if (!prev.isEmpty() && !prev.equals(id)) p.edit().remove("fixes:" + prev).remove("diag:" + prev).remove("ack:" + prev).remove("n404:" + prev).remove("born:" + prev).apply();   // σημεία και κατάσταση παλμού προηγούμενης εξόδου
        Intent i = new Intent(c, AlkTripService.class)
            .putExtra("id", id).putExtra("key", key).putExtra("url", call.getString("url", "")).putExtra("apikey", call.getString("apikey", ""))
            .putExtra("interval", (long) (call.getInt("interval", 180) * 1000)).putExtra("title", call.getString("title", "Alkyon")).putExtra("text", call.getString("text", ""));
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            JSObject r = new JSObject(); r.put("ok", true); call.resolve(r);
        } catch (Exception e) { call.reject("start: " + e.getMessage()); }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context c = getContext();
        c.stopService(new Intent(c, AlkTripService.class));
        // DOT-398-FINAL-6: keep = η ίδια έξοδος συνεχίζει με νέα δήλωση (stop → start)· τα πατήματα της οθόνης κλειδώματος που περιμένουν ΔΕΝ σβήνονται
        SharedPreferences.Editor e = c.getSharedPreferences(AlkTripService.PREFS, Context.MODE_PRIVATE).edit().remove("id").remove("key").remove("aFish").remove("aChange");
        if (!Boolean.TRUE.equals(call.getBoolean("keep", false))) e.remove("acts");
        e.apply();
        JSObject r = new JSObject(); r.put("ok", true); call.resolve(r);
    }

    @PluginMethod
    public void fixes(PluginCall call) {
        double since = call.getDouble("since", 0.0);
        SharedPreferences p = getContext().getSharedPreferences(AlkTripService.PREFS, Context.MODE_PRIVATE);
        String id = call.getString("id", p.getString("id", ""));
        JSArray out = new JSArray();
        try {
            JSONArray a = new JSONArray(p.getString("fixes:" + id, "[]"));
            for (int i = 0; i < a.length(); i++) { JSONArray f = a.getJSONArray(i); if (f.getDouble(2) > since) out.put(f); }
        } catch (Exception e) { }
        JSObject r = new JSObject(); r.put("fixes", out);
        try { r.put("diag", new JSObject(p.getString("diag:" + id, "{}"))); } catch (Exception e) { }   // 1.14.88: μετρητές διάγνωσης της υπηρεσίας
        call.resolve(r);
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject(); r.put("running", AlkTripService.running); call.resolve(r);
    }
}
