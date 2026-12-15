package com.alkyonfishing.app;

/* Alkyon m-crash (Dinos 15/12/2026 21:54 «Ναι»): αναφορές καταρρεύσεων (Sentry, ΕΕ: de.sentry.io), ανοιχτές από προεπιλογή, διακόπτης στο Προφίλ.
   Χωρίς IP, χωρίς χρήστη, χωρίς θέση, χωρίς στιγμιότυπα οθόνης, χωρίς sessions· μόνο κινητό, έκδοση και σημείο του κώδικα.
   JS: Capacitor.registerPlugin('AlkCrash') → get() {on}, set({on}) — ισχύει αμέσως όταν κλείνει, στην επόμενη εκκίνηση όταν ανοίγει. */

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import io.sentry.Sentry;
import io.sentry.android.core.SentryAndroid;

@CapacitorPlugin(name = "AlkCrash")
public class AlkCrashPlugin extends Plugin {
    static final String DSN = "https://b6e86fda951696a71b1caa73cf991edf@o4512606667997184.ingest.de.sentry.io/4512607181733968";
    static final String PREFS = "alkyon", KEY = "crash_on";

    static boolean on(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY, true); }

    /* από το MainActivity, πριν από το super.onCreate */
    static void start(Context c) {
        if (!on(c)) return;
        String ver = "?"; boolean dbg = false;
        try { ver = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; dbg = (c.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0; } catch (Throwable ignored) { }
        final String rel = "alkyon@" + ver; final String env = dbg ? "debug" : "production";
        try {
            SentryAndroid.init(c, o -> {
                o.setDsn(DSN);
                o.setSendDefaultPii(false);
                o.setAttachScreenshot(false);
                o.setAttachViewHierarchy(false);
                o.setEnableAutoSessionTracking(false);
                o.setEnableUserInteractionBreadcrumbs(false);
                o.setRelease(rel);
                o.setEnvironment(env);
                o.setBeforeSend((e, h) -> { e.setUser(null); e.setServerName(null); return e; });
            });
        } catch (Throwable ignored) { }
    }

    @PluginMethod
    public void get(PluginCall call) { JSObject r = new JSObject(); r.put("on", on(getContext())); call.resolve(r); }

    @PluginMethod
    public void set(PluginCall call) {
        boolean v = call.getBoolean("on", true);
        SharedPreferences.Editor ed = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit(); ed.putBoolean(KEY, v); ed.apply();
        if (!v) { try { Sentry.close(); } catch (Throwable ignored) { } }
        JSObject r = new JSObject(); r.put("on", v); call.resolve(r);
    }
}
