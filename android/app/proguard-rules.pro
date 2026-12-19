# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Add any project specific keep options here:

# react-native-config reads BuildConfig via reflection
-keep class kr.co.humake.BuildConfig { *; }

# React Native 0.82: these classes are looked up by name from C++ (JNI), so R8
# cannot see the references and strips them, crashing the release build at startup.
-keep class com.facebook.react.devsupport.CxxInspectorPackagerConnection { *; }
-keep class com.facebook.react.devsupport.CxxInspectorPackagerConnection$* { *; }
-keep class com.facebook.react.devsupport.InspectorFlags { *; }
-keep class com.facebook.react.interfaces.TaskInterface { *; }
-keep class com.facebook.react.runtime.cxxreactpackage.CxxReactPackage { *; }
-keep class com.facebook.hermes.** { *; }
