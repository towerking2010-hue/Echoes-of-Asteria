# Android build and release

The GitHub Actions workflow builds a debug APK from the repository source. It is suitable for sideload testing, not Play Store release. Install Node.js 20, Java 17 and Android SDK for local builds. Run npm install, npm test, npx cap add android (once), npx cap sync android, npm run android:lock-landscape, then build with ./gradlew assembleDebug from android/.

A Play Store release requires a privately stored signing keystore, signing configuration, privacy review and physical-device testing. Never commit keystores or passwords. Confirm touch controls, safe areas, rotation lock, save/restore and offline launch on a real device.
