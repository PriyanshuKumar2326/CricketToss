# Cricket Toss

A React Native Android app for cricket coin tosses and random team selection.

## Features

- Animated heads-or-tails tosses with cryptographically generated random values.
- An optional Hack Mode setting that returns the side opposite to the selected choice.
- Random Team Generator with bulk name entry, balanced teams, shuffle again, and saved results.
- Copy and share generated team lists.
- Optional toss and button sound effects.
- Settings and team-generator data stored locally on the device.

## Build for Android

Requirements: Node.js 18 or later, JDK 17, and the Android SDK.

```powershell
npm ci
cd android
.\gradlew.bat assembleRelease
```

The APK is created at `android/app/build/outputs/apk/release/app-release.apk`.

The Gradle wrapper scripts are included so contributors can build without installing Gradle separately. The Android SDK location belongs in the ignored `android/local.properties` file on each developer's machine.