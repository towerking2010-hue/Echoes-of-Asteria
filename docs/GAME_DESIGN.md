# Game design and implementation scope

## Premise

The Wanderer wakes in Dawn Village beneath a sky losing its stars. Elder Rowan explains that the seven spirits have fallen silent. Three echoes remain in the lands beyond the village: Life, Dreams and Memory. Arielle, a mysterious young woman with missing memories, joins the Wanderer. Restoring the echoes opens the Astral Sanctuary, where the Hollow King guards the silence.

## Regions and progression

1. **Dawn Village** — safe hub, Elder Rowan, Arielle, Kael the Smith, Mira the Herbalist and Little Nia. Rowan introduces the quest.
2. **Whispering Woods** — slimes guard the Life Echo. Moonleaf and crystal drops support crafting.
3. **Crystal Caverns** — wisps and golems guard the Dreams Echo.
4. **Forgotten Kingdom** — wraiths and knights guard the Memory Echo.
5. **Astral Sanctuary** — the Hollow King has two combat phases. After victory, speak with Arielle for the ending.

The three echoes gate the next region. The village is the checkpoint; after reaching the sanctuary, the boss checkpoint is stored.

## Combat and progression

Directional melee, dodge invulnerability, pursuing enemies, enemy contact damage, a radial Echo Burst, healing potions, drops, gold, XP, levels, and respawn. Defeated enemies may drop moonleaf, crystals or potions. Level-ups increase health and attack.

## Items and services

- Potions restore up to 55 HP.
- Moonleaf and gold can be exchanged with Mira for potions.
- Four crystals and 80 gold buy a weapon upgrade (+6 attack) or armor upgrade (+3 defense) from Kael.
- Ether is awarded by each restored story echo and powers Echo Burst.

## Persistence and controls

The game stores story flags, player stats, inventory, upgrades, settings, checkpoint and location in localStorage. The service worker caches the game shell for offline relaunch. Android is configured for landscape. Touch joystick and tap-to-move are available alongside keyboard controls.

## Current limitations

The current build uses procedural Canvas scenery and simple drawn actors rather than a finished hand-authored pixel-art sprite pack. It has short-form dialogue rather than a fully voiced/branched narrative; no original soundtrack; and no device-by-device QA yet. It is a playable prototype/vertical slice that still needs art production, audio/music, additional quests and enemy patterns, balancing, accessibility checks and physical Android testing before a production release.
