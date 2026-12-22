# Echoes of Asteria — Visual Reboot Art Direction

Status: art-direction package created; implementation handoff on the existing redesign branch.
Target: Android landscape, original top-down 16-bit pixel-art adventure.
Story: preserve the existing story, named characters, major reveals, Spirit Echoes and Hollow King ending. This document changes presentation and gameplay-world production, not the narrative canon.

## The visual bar

The previous procedural/canvas-heavy visual pass is not the final art direction and must not be treated as the release baseline. Do not attempt to make it acceptable through more gradients, CSS frames, palette tweaks or particle patches.

The target is a premium, handcrafted 16-bit adventure: authored tilemaps, deliberately composed spaces, distinctive silhouettes, rich but controlled palette ramps, readable animation and a coherent UI language. It should feel like a complete handheld RPG world, not a technical demo.

## Creative pillars

- Top-down 16-bit pixel art with visible deliberate pixel clusters; crisp nearest-neighbour presentation.
- Connected continent with handcrafted sub-areas, landmarks, interiors, dungeons, shortcuts, secrets and optional discoveries.
- Charming and expressive character sprites, not coloured generic actor shapes.
- Strong environmental storytelling: paths, elevation, water edges, foliage, architecture, props and lighting are authored together.
- Landscape-first mobile UI with comfortable thumb reach, readable text and consistent ornamental frames.
- Keep exploration real-time and special Spirit Trials turn-based; preserve the hybrid combat identity and story.

## Palette and visual language

Core palette: midnight indigo, deep ocean blue, jade, turquoise, warm amber, parchment ivory, lavender and restrained rose. Each region gets a distinct palette ramp and silhouette language. Use limited outline/shadow colours consistently. UI uses carved stone, aged parchment, brass, star-rune details and restrained highlights.

## Generated visual direction assets

These are first-pass visual concepts created in Magnific and retained in the user's Personal project:
- Echoes of Asteria logo concept: exact game title with celestial star-crystal emblem.
- Connected-world environment board: Dawn Village, Verdant Rootwood, Azurefall Caverns, Emberleaf Highlands and Astral Crown.
- Landscape mobile UI board: gameplay HUD, inventory, dialogue and connected parchment map.
- Protagonist sprite-sheet concept: consistent hero identity with directional movement and action poses.
- Initial overall art-direction board from the earlier visual exploration.

These are visual references, not yet engine-ready sprite atlases. Before runtime integration, artists/developers must inspect, crop, clean, align cells, confirm transparency, standardize frame dimensions and test readability at the game's logical resolution. Do not claim an AI concept sheet is a finished spritesheet.

## Production requirements

### World
- Replace runtime procedural terrain composition with authored tilemaps and scene layouts.
- Build region-specific tilesets including ground, transitions, paths, water edges/animation, cliffs, walls, roofs, bridges, foliage, props and landmarks.
- Every map must define collision, entrances/exits, spawn points, interactables and enemy zones from the same source data.
- The five story regions remain the narrative spine, with meaningful connected sub-areas and return loops.
- Add authored interiors and at least one substantial dungeon per major progression tier; puzzles must be readable and have a clear feedback loop.

### Characters
- Establish a canonical protagonist model sheet and matching sheets for Arielle, major NPCs, enemies and bosses.
- Create separate, documented animation strips: idle/walk in four directions, attack, dodge, hurt, interact, cast, victory and defeat where relevant.
- Keep sprite scale, pivot, outline, palette and frame timing consistent.
- Boss attacks need readable anticipation, active frames and recovery; don't rely only on a line telegraph.

### UI
- Redesign title, HUD, dialogue, pause, inventory, equipment, quest journal, world map, Spirit Trials, settings, save/load and reward screens as one system.
- Keep the game view dominant. Avoid overlapping quest text, names, health bars, controls and touch buttons.
- Landscape controls must be thumb-safe and configurable; keep action clusters separated from potion/utility controls.
- Use original pixel icons and nine-slice/pixel-frame assets, not emoji or generic system glyphs.
- Provide scalable text, reduced motion and clear focus/selection states.

### Implementation sequence
1. Approve the visual bible and lock canonical character proportions/palette.
2. Convert concept boards into clean production assets and authored tilesets.
3. Build one polished vertical-slice map (Dawn Village outskirts into Verdant Rootwood) with complete art, interactions, NPCs, UI and combat.
4. Validate the vertical slice at phone landscape resolution before expanding all regions.
5. Rebuild all region maps and dungeon spaces using the same production pipeline.
6. Replace every placeholder actor/effect/UI asset; then balance gameplay and perform physical Android QA.

## Acceptance gate

Do not call the game visually complete until:
- no procedural placeholder terrain/actors remain in player-facing scenes;
- each region is recognizable from its silhouette and palette alone;
- the protagonist and key cast have coherent authored sprite animations;
- the full UI family shares one visual system and is readable on a phone;
- the connected world has meaningful authored routes, interiors, puzzles and secrets;
- a fresh-save playthrough, save/reload, touch input, performance and audio are verified on real Android hardware.

## Release discipline

Continue on `redesign/gba-connected-world` and keep PR #1 as a draft. Do not merge to `main`, overwrite the previously supplied APK or claim physical-device verification without explicit evidence.
