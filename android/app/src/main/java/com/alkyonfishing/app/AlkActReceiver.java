package com.alkyonfishing.app;

/* Τεχνητά στην οθόνη κλειδώματος (branch lock-actions, 29/11/2026 · ΘΕΛΕΙ ΕΓΚΡΙΣΗ πριν ανέβει σε store).
   Τα κουμπιά «🐟 Ψάρι» και «Άλλαξα → …» της μόνιμης ειδοποίησης της εξόδου (AlkTripService) έρχονται εδώ, χωρίς να ξεκλειδώσεις.
   Κρατιούνται σε ουρά (prefs «acts»: [act, t, lat, lon]) με την ώρα και την τελευταία θέση, και η εφαρμογή τα περνά όταν τρέχει
   (AlkTripPlugin → event «tripAction») ή όταν ξανανοίξει (AlkTripPlugin.actions). Τίποτα δεν στέλνεται σε server. */

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.Build;

import org.json.JSONArray;

public class AlkActReceiver extends BroadcastReceiver {
    static final String ACTION = "com.alkyonfishing.app.TRIP_ACT";

    @Override public void onReceive(Context c, Intent i) {
        if (i == null || !ACTION.equals(i.getAction())) return;
        String act = i.getStringExtra("act");
        if (!"fish".equals(act) && !"change".equals(act)) return;
        SharedPreferences p = c.getSharedPreferences(AlkTripService.PREFS, Context.MODE_PRIVATE);
        if (p.getString("id", "").isEmpty()) return;   // δεν υπάρχει ενεργή έξοδος
        long t = System.currentTimeMillis();
        double lat = Double.longBitsToDouble(p.getLong("lastLat", Double.doubleToLongBits(Double.NaN)));
        double lon = Double.longBitsToDouble(p.getLong("lastLon", Double.doubleToLongBits(Double.NaN)));
        try {
            JSONArray a = new JSONArray(p.getString("acts", "[]"));
            JSONArray e = new JSONArray(); e.put(act); e.put(t); if (!Double.isNaN(lat)) { e.put(lat); e.put(lon); }
            a.put(e); while (a.length() > 200) a.remove(0);
            p.edit().putString("acts", a.toString()).apply();
        } catch (Exception ex) { }
        try {   // σύντομη δόνηση: «το έγραψα»
            Vibrator v = (Vibrator) c.getSystemService(Context.VIBRATOR_SERVICE);
            if (v != null) { if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(60, VibrationEffect.DEFAULT_AMPLITUDE)); else v.vibrate(60); }
        } catch (Exception ex) { }
        AlkTripPlugin.emit(act, t);
    }
}
