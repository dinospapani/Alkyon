package com.alkyonfishing.app;

import android.os.Bundle;
import android.view.KeyEvent;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AlkBaroPlugin.class); /* 1.13.8: βαρόμετρο του κινητού */
        registerPlugin(AlkNetPlugin.class); /* 1.13.1: «Δίκτυο σκάφους» (NMEA μέσω WiFi) */
        registerPlugin(AlkWatchPlugin.class); /* ρολόι Wear OS: κωδικός σύνδεσης */
        registerPlugin(AlkTripPlugin.class); /* 1.14.83: GPS εξόδου με σβηστή οθόνη */
        registerPlugin(AlkKeyPlugin.class); /* 1.14.213: κουμπί Bluetooth / ένταση = ψάρι σε έξοδο */
        registerPlugin(AlkUpdatePlugin.class); /* 1.14.102: νέα έκδοση από το Google Play μέσα στην εφαρμογή */
        super.onCreate(savedInstanceState);
    }

    /* 1.14.213 rod-key: όσο είναι ενεργό (έξοδος ή δοκιμή), ένταση +/−, Enter, play/pause και κάμερα γίνονται «πάτημα» για την εφαρμογή
       και δεν αλλάζουν την ένταση. Το «πόσα πατήματα» (1 = ψάρι, 2 = χάθηκε) το μετρά το v4/rodkey.js. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (AlkKeyPlugin.enabled) {
            int c = e.getKeyCode();
            if (c == KeyEvent.KEYCODE_VOLUME_UP || c == KeyEvent.KEYCODE_VOLUME_DOWN || c == KeyEvent.KEYCODE_ENTER || c == KeyEvent.KEYCODE_NUMPAD_ENTER
                    || c == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || c == KeyEvent.KEYCODE_HEADSETHOOK || c == KeyEvent.KEYCODE_CAMERA) {
                if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) AlkKeyPlugin.emit(String.valueOf(c));
                return true;
            }
        }
        return super.dispatchKeyEvent(e);
    }
}
