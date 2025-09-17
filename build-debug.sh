#!/bin/bash

echo "🚀 Building Debug APK..."

# Clean build
cd android && ./gradlew clean

# Build debug APK
./gradlew assembleDebug

if [ $? -eq 0 ]; then
    echo "✅ Debug APK built successfully!"
    echo "📍 Location: android/app/build/outputs/apk/debug/app-debug.apk"
else
    echo "❌ Debug build failed!"
    exit 1
fi