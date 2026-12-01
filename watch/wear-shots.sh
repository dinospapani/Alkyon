#!/bin/bash
# Alkyon · στιγμιότυπα του ρολογιού Wear OS στον προσομοιωτή (CI). Δεν αλλάζει τίποτα· μόνο για έλεγχο της εμφάνισης.
set -x
P=com.alkyonfishing.app
APK=$(ls apk/*.apk | head -1)
mkdir -p shots
adb install -r "$APK" || exit 1
adb shell pm grant $P android.permission.ACCESS_FINE_LOCATION
adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell wm size
S=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${S%x*}; H=${S#*x}; CX=$((W/2)); CY=$((H/2))
shot(){ sleep "${2:-3}"; adb exec-out screencap -p > "shots/$1.png"; }
adb shell input keyevent KEYCODE_WAKEUP; sleep 3
for t in 1 2 3 4 5 6; do adb shell am start -W -n $P/com.alkyonfishing.app.wear.ui.MainActivity; sleep 8
  adb shell dumpsys window | grep -E "mCurrentFocus|mFocusedApp" | grep -q alkyonfishing && break; done
# στιγμιότυπα για προβολή: χωρίς το κόκκινο νυχτερινό (ρύθμιση nightRed=false), μέσω run-as (debug)
adb shell am force-stop $P; sleep 2
cat > /tmp/nr.sh <<'SH'
f=shared_prefs/alk.xml
mkdir -p shared_prefs
if [ -f $f ]; then grep -q nightRed $f || sed -i 's#</map>#    <boolean name="nightRed" value="false" />\n</map>#' $f
else printf '<?xml version="1.0" encoding="utf-8" standalone="yes" ?>\n<map>\n    <boolean name="nightRed" value="false" />\n</map>\n' > $f; fi
cat $f
SH
adb push /tmp/nr.sh /data/local/tmp/nr.sh
adb shell chmod 755 /data/local/tmp/nr.sh
adb shell run-as $P sh /data/local/tmp/nr.sh
adb shell am start -W -n $P/com.alkyonfishing.app.wear.ui.MainActivity; sleep 8
shot 00-welcome 8
# OK στο καλωσόρισμα (κουμπί κάτω-κέντρο) και STEM_1 ως εφεδρεία
adb shell input tap $CX $((H*84/100)); sleep 2
adb shell dumpsys window | grep -q alkyonfishing || adb shell am start -W -n $P/com.alkyonfishing.app.wear.ui.MainActivity
shot 01-today 10
# όλες οι σελίδες: αργό σύρσιμο προς τα πάνω, 2 στιγμιότυπα ανά σελίδα (0 Σήμερα · 1 Έξοδος · 2 Σημείο · 3 Μέρες · 4 Πίεση · 5 Καλαμάρι)
for i in 1 2 3 4 5 6 7; do
  adb shell input swipe $CX $((H*80/100)) $CX $((H*20/100)) 600; shot p$i-a 3; shot p$i-b 2
done
# πίσω στη σελίδα «Έξοδος» και έναρξη εξόδου
for i in 1 2 3 4 5 6; do adb shell input swipe $CX $((H*20/100)) $CX $((H*80/100)) 600; sleep 2; done
adb shell input swipe $CX $((H*80/100)) $CX $((H*20/100)) 600; sleep 2
shot 07-trip-idle 3
adb shell input tap $CX $((H*58/100))
shot 08-trip-started 3
shot 09-trip-live 4
# μενού καταγραφής (κουμπί ≡ κάτω)
adb shell input tap $CX $((H-16))
shot 10-log-menu 3
adb shell input swipe $CX $((H*3/4)) $CX $((H/4)) 250; shot 11-log-menu-2 2
adb shell input keyevent KEYCODE_BACK; sleep 1
adb logcat -d | grep -iE "alkyon|AndroidRuntime|FATAL" | tail -60 > shots/logcat.txt
