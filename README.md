# File Uploader

A React Native file upload application with real device gallery access, chunked upload with progress.


## Tech Stack

- **Frontend**: React Native
- **Backend**: Express.js with chunked upload support


## Prerequisites

### Required Software
- **Node.js**: v16 or higher
- **Android Studio**: Latest version with Android SDK
- **Java Development Kit**: JDK 17
- **Android SDK**: API

### Android SDK Setup
1. Install Android Studio
2. Install Android SDK API 
3. Set up environment variables:
   ```bash
   export ANDROID_HOME=$HOME/Library/Android/sdk 
   export PATH=$PATH:$ANDROID_HOME/emulator
   export PATH=$PATH:$ANDROID_HOME/tools
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   ```

## Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd FileUploader/
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Android local.properties**
   ```bash
    # manually create android/local.properties:
   echo "sdk.dir=/Users/$USER/Library/Android/sdk" > android/local.properties
   ```

4. **Start the application**
   ```bash
   # Option A: Development with server
   npm run server  # Terminal 1
   npm start       # Terminal 2
   npm run android # Terminal 3

   # Option B: APK build
   cd android && ./gradlew assembleDebug
   ```


## Building & Running

### Development Mode
```bash
# Start backend server
npm run server

# Start Metro bundler
npm start

# Run on Android (requires device/emulator)
npm run android
```

### APK Build
```bash
# Build debug APK
cd android && ./gradlew assembleDebug

# APK location: android/app/build/outputs/apk/debug/app-debug.apk

# Clean build (if needed)
cd android && ./gradlew clean

```

### Building for Production
```bash
# Generate release APK
cd android && ./gradlew assembleRelease

```