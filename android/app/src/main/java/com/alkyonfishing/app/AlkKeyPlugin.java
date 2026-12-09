package com.alkyonfishing.app;

/* Alkyon 1.14.213 · rod-key (Κ6.4 Rod button, επιλογή Α, Dinos 8/12/2026): «Κουμπί Bluetooth = ψάρι».
   JS: Capacitor.registerPlugin('AlkKey')
     setEnabled({on}) → η εφαρμογή ζητά να πιάνονται τα πλήκτρα (μόνο όταν είναι ενεργό ΚΑΙ τρέχει έξοδος, ή στη δοκιμή της σελίδας)
     event 'key' {k} → πατήθηκε ένταση +/−, Enter, play/pause ή κάμερα (κουμπιά κινητού ή τηλεχειριστήριο κάμερας Bluetooth)
   Το MainActivity.dispatchKeyEvent ρωτά το enabled· όταν είναι κλειστό, τα πλήκτρα δουλεύουν όπως πάντα. */

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "AlkKey")
public class AlkKeyPlugin extends Plugin {
    static volatile boolean enabled = false;
    private static AlkKeyPlugin inst = null;

    @Override
    public void load() { inst = this; }

    @PluginMethod
    public void setEnabled(PluginCall call) {
        enabled = Boolean.TRUE.equals(call.getBoolean("on", false));
        JSObject r = new JSObject(); r.put("on", enabled); call.resolve(r);
    }

    static void emit(String k) {
        AlkKeyPlugin p = inst; if (p == null) return;
        JSObject o = new JSObject(); o.put("k", k); p.notifyListeners("key", o);
    }
}
