# Release R8 / ProGuard hardening for Imposter (Offline)

# Preserve main entry point & Capacitor bridge annotations/classes
-keep class com.imposterparty.offline.MainActivity { *; }
-keep class com.imposterparty.offline.MainActivity$AndroidGameBridge { *; }
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Strip verbose/debug/info logs from release APK
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
    public static int i(...);
}

# Strip source file names from stack traces for reverse-engineering resistance
-renamesourcefileattribute SourceFile
-dontwarn com.getcapacitor.**
