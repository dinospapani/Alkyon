# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile

# ---- Alkyon (android-r8, 5/12/2026) ----
# Ο δικός μας κώδικας (plugins του Capacitor, υπηρεσία εξόδου, receivers) είναι μικρός: τον κρατάμε ολόκληρο, χωρίς μετονομασία,
# ώστε να μη σπάσει τίποτα που καλείται από το JavaScript ή από το manifest. Το μέγεθος που κερδίζουμε είναι στις βιβλιοθήκες.
-keep class com.alkyonfishing.app.** { *; }
# Capacitor: plugins και μέθοδοι που καλούνται από το JavaScript (το capacitor-android έχει και δικούς του κανόνες· εδώ για σιγουριά)
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public <methods>; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keep class com.getcapacitor.** { *; }
# Ονόματα αρχείων/γραμμών στα σφάλματα (για τα crash reports του Play, μαζί με το mapping.txt που μπαίνει στο AAB)
-keepattributes SourceFile,LineNumberTable,*Annotation*,Signature,InnerClasses,EnclosingMethod
-renamesourcefileattribute SourceFile
