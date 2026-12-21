# Echoes of Asteria

An offline-first, landscape Android action RPG. Explore five regions, meet the people of Asteria, recover the Life, Dreams and Memory echoes, and face the Hollow King.

## Current playable build

- Five explorable regions: Dawn Village, Whispering Woods, Crystal Caverns, Forgotten Kingdom and Astral Sanctuary.
- Story dialogue, Elder Rowan, Arielle, a village smith, herbalist and supporting NPCs.
- Optional side quest **A Little Light**: help Nia rebuild her family's star lantern by gathering crystals and moonleaf; earn gold, potions and Ether.
- Live main-quest tracker for guardian defeat requirements in the woods, caverns and kingdom.
- Arielle joins the journey and follows the player after the village introduction.
- Touch joystick, tap-to-move, attack, dodge, Echo Burst and potion controls.
- Enemy pursuit and contact damage, boss phases, drops, gold, XP, leveling and respawn.
- Inventory, quest journal, world map, equipment upgrades and potion crafting.
- Local autosave/manual save, offline service-worker cache and synthesized sound effects.
- Landscape orientation for Android.

This is a substantially expanded playable vertical slice, not a claim of commercial/production completion. It still needs real-device QA, original finished pixel-art assets/animations, music, deeper story content, balance and accessibility review.

## Play in a browser

Serve the `www` directory over localhost or HTTPS (service workers do not run from `file://`). The title screen offers New Journey and Continue Journey. Progress is stored locally in that browser/device.

## Build Android debug APK

The GitHub Actions workflow builds the APK directly from committed source files on pushes to `main`; no source ZIP upload is required.

- Open the repository's **Actions** tab.
- Open the latest **Android APK** run.
- Download the `echoes-of-asteria-android-debug` artifact.
- Extract the artifact ZIP; install `app-debug.apk` on an Android device.

The debug APK is intended for sideload testing. It is not a Play Store release and is signed with the temporary debug key.

## Controls

| Action | Touch | Keyboard |
|---|---|---|
| Move | Left virtual joystick or tap ground | WASD / arrow keys |
| Interact | TALK | E / Enter |
| Attack | ATTACK | J / Space |
| Dodge | DODGE | K |
| Echo Burst | ECHO | Q |
| Use potion | POTION | H |
| Pause/menu | Menu | Escape |

## Build locally

Requires Node.js 20+, Java 17 and Android SDK.

```sh
npm install
npm test
npx cap add android
npx cap sync android
npm run android:lock-landscape
cd android && ./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`. A signed release requires a private keystore and a separate release-signing setup. Never commit signing keys or passwords.
