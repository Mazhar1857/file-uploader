#!/bin/bash

echo "🚀 Building Release APK..."

# Clean build
cd android && ./gradlew clean

# Build release APK
./gradlew assembleRelease

if [ $? -eq 0 ]; then
    echo "✅ Release APK built successfully!"
    echo "📍 Location: android/app/build/outputs/apk/release/app-release.apk"
    echo ""
    echo "📋 Release APK Details:"
    ls -lh android/app/build/outputs/apk/release/app-release.apk
else
    echo "❌ Release build failed!"
    exit 1
fi