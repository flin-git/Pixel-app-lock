# Building the Pixel App Lock APK

This web workspace does not include the Android SDK or Gradle, so it cannot emit a compiled `.apk` binary directly. All native Android wrapper files and a GitHub Actions workflow are included so you can generate the real APK automatically:

## Option 1: Build APK in the Cloud (Recommended — No Android Studio Needed)
1. Push this project to GitHub.
2. Open the **Actions** tab and run **Build Pixel App Lock APK**.
3. Download the compiled `PixelAppLock-debug-apk` artifact (`app-debug.apk`).
4. Copy it to your Pixel phone and install it.

## Option 2: Build Locally with Capacitor + Android Studio
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
# Copy files from android-apk/ into android/app/src/main/
cd android && ./gradlew assembleDebug
```

## Optional: Enforce Impossible-to-Disable Protection on a Pixel
On a freshly reset Pixel profile (before adding Google accounts):
```bash
adb shell dpm set-device-owner com.pixel.applock/.admin.PixelDeviceAdminReceiver
```
