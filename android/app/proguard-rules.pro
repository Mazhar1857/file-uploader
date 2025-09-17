# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# Add any project specific keep options here:

# Keep native modules
-keep class com.fileuploader.** { *; }

# Keep react-native-blob-util
-keep class com.ReactNativeBlobUtil.** { *; }
-keep class io.github.elyx0.reactnativeblobutil.** { *; }

# Keep React Native classes
-keep class com.facebook.react.** { *; }
-keep class com.facebook.soloader.** { *; }

# Keep all native methods
-keepclasseswithmembernames class * {
    native <methods>;
}

# Keep GalleryPicker native module
-keep class com.fileuploader.GalleryPickerModule { *; }
-keep class com.fileuploader.GalleryPickerPackage { *; }

# Hermes related
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }

# Keep JavaScript interface
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep network-related classes for server discovery
-keep class java.net.** { *; }
-keep class javax.net.** { *; }
-keep class android.net.** { *; }

# Keep fetch API and networking
-keep class com.facebook.react.modules.network.** { *; }
-keep class com.facebook.react.modules.fetch.** { *; }

# Preserve JSON parsing for server responses
-keep class org.json.** { *; }
-keepclassmembers class * {
    public ** json*(...);
}

# Keep AbortController and related classes for fetch timeout
-keep class com.facebook.react.bridge.** { *; }
-keep class com.facebook.react.common.** { *; }
