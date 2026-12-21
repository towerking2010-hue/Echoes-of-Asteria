# Echoes of Asteria

An offline-first, single-player top-down pixel-art action RPG designed for Android landscape play. The world is rendered procedurally on Canvas; no paid assets, account, network gameplay service, or API key is required.

## Build

Node.js 20+, Java 17 and Android SDK are required for a local Android build. GitHub Actions also runs the web tests and creates a debug APK artifact on pushes to `main`.

```sh
npm install
npm test
npx cap add android # first build only
npx cap sync android
npm run android:lock-landscape
cd android && ./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`. The debug APK is for sideload testing. A Play Store release requires a private signing key and device testing.

## Controls

On Android, use the left virtual joystick or tap the world to move. TALK, ATTACK, DODGE and ECHO are on the right. Progress is saved locally. Keyboard: WASD/arrows, E/Enter interact, Space/J attack, K dodge, Q Echo Burst, Esc menu.
