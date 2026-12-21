# Echoes of Asteria — Production Progress

Last updated: 2026-12-21

## Current development target

- Branch: `redesign/gba-connected-world`
- Draft pull request: https://github.com/towerking2010-hue/Echoes-of-Asteria/pull/1
- Main branch and the previously supplied APK remain untouched.
- Release target: Android landscape, offline-first.

## Implemented in the redesign branch

- Master redesign specification covering the GBA-inspired visual direction, connected-world structure, hybrid combat, interface, technical architecture, milestones and release gates.
- First pixel-rendering pass with crisp terrain tiles, region palettes, pixel-style actor sprites, ambient accents and a vignette.
- First Dawn Village landmark composition with houses, signposts, path and river.
- Map collision adjustments for village water/buildings and carved routes to story landmarks.
- Handheld-inspired title screen, HUD, menus, dialogue panels and touch controls.
- Connected route chart in the World Map menu.
- Turn-based Spirit Trials for Life, Dreams and Memory with Strike, Guard, Ether Technique, Potion and Arielle Bond actions. These encounters share the player's health, inventory, equipment progression and story flags with real-time overworld combat.
- Regression tests for visual integration, navigable map routes, world-map UI and hybrid trial behavior.
- Browser smoke test expanded to capture gameplay and world-map previews; workflow configured to publish those previews alongside the debug APK.
- Original synthesized ambient score with five region-specific musical palettes, a saved music toggle, and mobile audio-context unlock from the Begin/Continue gesture.
- Hollow King combat now shows an aimed attack telegraph before firing; its second phase fires a three-projectile spread and uses corrected, normalized orbit movement.
- Android lifecycle handling now saves on app background/page hide and clears held movement/attack inputs to prevent stuck controls after returning to the game.
- Player pixel actor now has direction-specific facing poses and alternating walk frames; slime and wisp idle bobbing adds motion to the overworld. This is a first animation pass, not the final authored sprite-sheet set.
- Five optional Ancient Star Shrines are now placed along the five regions' main routes. Each can be awakened once for +8 maximum HP, a full heal, +1 Ether, XP and a persistent checkpoint; repeat visits give a story response without duplicating rewards. Automated integrity coverage was added.
- Pause menu now includes Equipment and Spirit Bonds journals, showing blade/guard upgrade ranks and combat stats, companion/echo restoration, boss resolution, and shrine discovery count.
- Star Shrines have a distinct animated pixel landmark with a soft pulse and a different awakened state, rather than reusing the generic NPC sprite.\n- Added region-specific ambient motes, firefly-like glows, crystal dust, drifting ash and astral twinkles, plus a soft region-tinted lighting vignette; the effect is deterministic and uses no external assets.\n- Added five region-specific hidden treasure caches with unique supply bundles, gold and XP; each cache has a distinct pixel chest landmark and a persistent one-time reward flag.

## Validation status

- Star Shrine, Equipment and Spirit Bonds changes have new automated tests, including a check for the unique shrine landmark renderer. Their GitHub Actions runs are queued/in progress; these additions are not yet CI-verified.

- Shrine/checkpoint implementation and regression coverage are committed after the last fully verified CI snapshot. Their new commit has not yet been covered by a successful workflow run; do not treat the previous CI result as validation of these changes.

- Earlier redesign commits passed the repository test suite, Chromium startup/canvas smoke test, and Android debug packaging.
- Earlier baseline run `50751247880` also passed the same automated pipeline; it predates the current shrine and atmosphere additions.
- The verified run published `echoes-of-asteria-android-debug` (artifact ID `17415329714`, 3,393,646 bytes) and `asteria-redesign-previews` (artifact ID `17415958045`, 422,505 bytes). These are CI artifacts; the APK is a debug build, not a signed release package.
- Chromium testing is not physical Android testing. No Galaxy A31 device QA has been completed for this redesign.

## Still required before calling the game finished

1. Replace code-drawn placeholder scenery with a consistent, handcrafted tileset and authored maps for every region and sub-area; ambient atmosphere and hidden cache landmarks are now layered on top of the procedural maps.
2. Produce complete player, NPC, companion, enemy and boss sprite sheets with directional walk/idle/attack/hurt/cast animations; player facing/walk frames and creature idle motion have an initial procedural pass.
3. Build the genuinely connected continent, dungeons, interiors, shortcuts, secrets and optional exploration content; the five Star Shrines are the first optional exploration/checkpoint layer, not a substitute for dungeons.
4. Complete and balance real-time combat, spirit trials, bosses, progression, quests, items, equipment and companion abilities; the Hollow King now has a readable wind-up and escalated second phase.
5. Finish all story content, dialogue, character moments, and a fuller original music and sound-design pass; the first regional ambient score is now in place.
6. Complete the full UI set: bag, equipment, quest journal, discovered-area map, spirit bonds, settings, save management and battle screens; equipment and bond journals now have first functional screens, while dedicated battle presentation and broader UI polish remain.
7. Add accessibility options, localization readiness, performance profiling and save migration coverage.
8. Test on physical Android devices including the Galaxy A31; fix touch, aspect-ratio, lifecycle, offline and performance issues. App-background saving and stuck-input recovery have initial automated coverage, but still need device verification.
9. Produce and verify the final Android release package. Debug APKs are test builds, not final signed releases.
10. Complete an end-to-end playthrough from a fresh save through all three Echoes, the Hollow King, and the ending; add automated coverage for save migration, region gates, rewards, and defeat/recovery before release.

## Release discipline

Do not merge the draft PR or replace the existing main-branch build until the full release gates pass. A successful build is not evidence that the complete game is finished.

## Visual refinement — 2026-12-21

- Reworked player and creature pixel silhouettes with layered palettes, directional face details, clearer gear, and two-frame foot animation.
- Added a subtle boss aura and directional attack arc without changing combat state or collision behavior.
- Normalized sprite frame widths before drawing for consistent handheld-scale rendering.
- Added five region-specific animated landmark compositions: Dawn Village fountain and lantern, Whispering Woods elder tree, Crystal Caverns geode, Forgotten Kingdom arch, and Astral Sanctuary star gate.
- Added integrity coverage for the refined sprite renderer and regional landmark set.
- The last fully completed baseline CI run (#81, commit `75447bb`) succeeded. The newer art commits still need their own completed CI run.

## Release gate (still open)

- The current workflow produces a **debug APK**, not a signed store/release package.
- CI and browser smoke do not replace a real install/play session on a physical Android device.
- Remaining release work: complete the full story and dungeon content pass, validate all five regions and the ending in a continuous playthrough, check touch controls/audio/performance on a Galaxy A31-class device, and publish a fresh APK only after those checks.
- Added five optional, region-specific Star Memories as persistent lore collectibles. Each has a unique two-part story fragment, a small XP reward, a dedicated pixel-stone landmark, and a repeat-visit response; regression coverage checks the save flags, reward, dialogue and renderer.

- Added the optional **Starfall Vault** beneath the Forgotten Kingdom: a separate room-based dungeon map with connected chambers, a return portal, five encounters, a persistent elite sentinel, and a one-time reliquary reward. The reward includes 250 gold, five crystals, two Ether and three potions.
- Dungeon location/return point persists across saves; defeat safely returns the player to the overworld checkpoint.
- Added the Vault to the Quest Journal and corrected smith weapon upgrades so the +6 attack bonus is not counted twice. Smith purchases now refresh and autosave.
- Added regression coverage for the dungeon state, encounters, return route, rewards, quest entry and equipment damage calculation. Latest CI is pending for these commits.

- The refined layered sprite renderer is now wired into the live gameplay draw loop for the player, NPCs, companion and enemies (the earlier renderer had been defined but not yet activated). Directional poses, walk frames, boss aura and attack arc now affect the actual game view.
- Starfall Vault floors now include luminous rune inlays, and the Forgotten Kingdom's outdoor landmark is hidden while inside the dungeon.
- The Vault Sentinel now uses the game's telegraphed ranged-boss behavior, a boss-scale sprite and health bar, while keeping a distinct defeat/reward path from the Hollow King.
- Extended the Chromium browser smoke test to load a saved region-three journey, enter the Starfall Vault, verify the dungeon and return point were persisted, use the return portal, and confirm the save returns to the Forgotten Kingdom. A dedicated Vault screenshot is captured in CI.
- Dungeon boundary movement is isolated from the overworld region transitions, so reaching an interior wall cannot accidentally warp the player into another region. Regression coverage protects both map edges.
