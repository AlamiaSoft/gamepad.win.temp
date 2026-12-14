# gamepad.win — Level Generation & Script Developer Guide

This guide documents the deterministic level generators, solvability invariants, schemas, and reusable multi-year CLI script for `gamepad.win`. Dev agents extending existing games, tuning difficulty curves, or adding new games should follow these exact contracts so Daily seeds, 1v1 Duels, Endless runs, and offline pack exports stay 100% deterministic.

---

## 1. Architecture & Key Files

| File | Purpose |
|------|---------|
| `src/game/prng.ts` | FNV-1a `hashString`, `mulberry32` PRNG, UTC date helpers (`getTodayUTCDateString`, `getDailyNumber`), and `createPlanetGenerator` for Orbit Snap (per-seed randomized planet openings). |
| `src/game/levelGenerator.ts` | Core procedural generators for **Flip & Stick** (`generateFlipLevel`), **Pocket Golf** (`generateGolfLevel` with 36 archetypes), **Ricochet Shot** (`generateRicochetLevel`), **Tiny Horde** (`generateHordeLevel` with 45 sector archetypes), and cross-game year-round packs (`generateDayLevelPack`, `generateYearLevelPack`). |
| `src/game/sliceEngine.ts` | Half-plane polygon slicer and 18 procedural convex/compound shape builders (`makeRegularPolygon`, `makeConvexHull`, `createObjectCatalog`). |
| `src/game/golfUgc.ts` | User-generated Pocket Golf course schema (`GolfUgcCourse`), procedural `generateRandomGolfCourse` draft generator, Base64URL serializer (`?golf_ugc=...`), and local course library (`gamepad_win_golf_ugc_v1`). |
| `src/game/arcadeUgc.ts` | Unified Creator Workshop schemas across 9 games (Tier 1/2/3), `computeConvexHull`, `generateRandomUgc` randomizer, Base64URL serializer (`?ugc=...`), and local creation library (`gamepad_win_arcade_ugc_v1`). |
| `scripts/generate-year-levels.ts` | Reusable CLI script that exercises `generateYearLevelPack()` to generate, benchmark, and optionally export 365+ days of levels across all 11 games. |

---

## 2. Reusable Multi-Game CLI Script (`scripts/generate-year-levels.ts`)

Run the generator directly with `tsx` (zero build step required):

```bash
# Generate and verify 365 days × 5 stages across all 11 games (20,075 total stages)
npx tsx scripts/generate-year-levels.ts

# Customize day count, stages per day, start year, and JSON output path
npx tsx scripts/generate-year-levels.ts --days 365 --stages 5 --year 2026 --out /tmp/year-levels-2026.json

# Generate a 2-year bundle (730 days)
npx tsx scripts/generate-year-levels.ts --days 730 --stages 6 --year 2026 --out ./dist/year-pack.json
```

### Supported CLI Flags
| Flag | Default | Description |
|------|---------|-------------|
| `--days` | `365` | Number of consecutive UTC days to generate starting Jan 1 of `--year`. |
| `--stages` | `5` | Stages/holes generated per game per day. |
| `--year` | `2026` | Calendar start year passed to `getDateStringFromDayOffset(year, dayOffset)`. |
| `--out` | *(empty)* | Optional path to write the full `YearDayLevelPack[]` JSON bundle. Parent directories are created automatically. |

---

## 3. Deterministic Seeding Contract

All Daily seeds and cross-game generators MUST derive seeds exclusively from `hashString` + `mulberry32` (never `Math.random()` inside a generator):

```ts
// Daily seed format used identically by engines and scripts:
const seed = getDailyGameSeed(dateStr, gameId);
// -> hashString(`gamepad-win:${dateStr}:${gameId}`)
```

Per-stage sub-seeds mix the run seed with the stage index using 32-bit unsigned multiplication:
- **Flip & Stick**: `(seed ^ Math.imul(stageIndex + 11, 2654435761)) >>> 0`
- **Pocket Golf**: `(seed ^ Math.imul(holeIndex + 37, 2246822519)) >>> 0`
- **Ricochet Shot**: `(seed ^ Math.imul(stageIndex + 53, 2654435761)) >>> 0`
- **Tiny Horde**: `(seed ^ Math.imul(levelIndex + 71, 2654435761)) >>> 0`
- **Generic Stage Specs**: `(seed ^ Math.imul(stageIndex + 17, 2654435761)) >>> 0`

**Rule for Dev Agents**: Never change the seed mixing constants or `gamepad-win:${dateStr}:${game}` string format for released games, or historical Daily / 1v1 Duel share links will diverge.

---

## 4. Per-Game Level Schemas & Solvability Invariants

### A. Flip & Stick (`generateFlipLevel(seed, stageIndex)`)
- **Corridor Bounds**: Fixed vertical corridor `topY = 74`, `bottomY = 506` (`midY = 290`).
- **Biomes**: `'neon_loft' | 'cyber_lab' | 'magma_foundry' | 'mint_station'`.
- **Scaling**: `difficulty = Math.min(1, (stageIndex - 1) / 14)`, `speed = Math.round(270 + difficulty * 215)` px/s, `length = Math.round(1950 + Math.min(1900, (stageIndex - 1) * 185))` px.
- **Obstacle Kinds (`FlipObstacle`)**: `'spike'`, `'saw'`, `'vacuum'`, `'laser'`, `'boost'`.
- **Solvability Invariant**: `minGap = Math.max(155, Math.round(speed * 0.46))` guarantees sufficient horizontal reaction time to cross the `432px` corridor.

### B. Pocket Golf (`generateGolfLevel(seed, holeIndex)`)
- **Logical Viewport & Course Bounds**: Canvas logical space is `420×640`; default playable bounds `{ x: 24, y: 84, w: 372, h: 492 }`.
- **Biomes**: `'midnight_links' | 'neon_putting' | 'solar_dunes' | 'glacier_park'`.
- **Course Elements**:
  - `walls: GolfWall[]` (static bricks or moving patrol gates)
  - `rails: GolfRail[]` (angled segment deflectors)
  - `bumpers: GolfBumper[]` (circular pinball bumpers)
  - `zones: GolfZone[]` (`'sand'`, `'boost'`, `'water'` splash reset, `'ice'` low-friction slick rink)
  - `portals: GolfPortal[]` (linked A ↔ B warp rings)
  - `spinners: GolfSpinner[]` (rotating windmill blades checked in `isHoleReachable`)
- **36 Distinct Archetypes (`TOTAL_GOLF_ARCHETYPES = 36`)**: Split islands, chicanes, pinball gardens, bank corners, portal warps, moving gates, water moats, ice speedways, windmill spinners, double-bridge straits, diamond pinballs, slingshot canyons, L-pockets, split twin gates, crosshairs, spiral deflectors, ricochet zigzags, corner nests, and championship finales.
- **Solvability Invariant (`isHoleReachable`)**: Validates up to `24` candidates via radial launch physics simulation (`48` angles × `2` velocities, checking water hazards, rails, walls, and spinner center clearance) before returning a hole.

### C. Ricochet Shot (`generateRicochetLevel(seed, stageIndex)`)
- **Arena Bounds**: `{ x: 24, y: 84, w: 372, h: 492 }` with emitter positioned along bottom deck.
- **Elements**: `walls` (`'steel'` reflectors & `'glass'` shatterable barriers) and `targets` (`'bot'`, `'barrel'` chain-detonation, `'armored'` 2-HP targets), with 6 distinct tactical bunker/gallery/fortress layouts mixed per seed.

### D. Tiny Horde (`generateHordeLevel(seed, levelIndex)`)
- **45 Distinct Sector Archetypes (`TOTAL_HORDE_ARCHETYPES = 45`)**: Cycles through 45 named sector layouts and 4 biomes (`'orbital_dock'`, `'nebula_rift'`, `'magma_core'`, `'cryo_sector'`), scaling smoothly past Sector 45 (`Mk.2`, `Mk.3`, etc.) in Endless runs.
- **Arena & Obstacles**: Dynamic arena bounds (`520..620` half-width) with 9 tactical obstacle patterns (`'pillar'` cover columns and `'beacon'` fire-rate boost relays), validated outside a `125px` safe spawn circle around `(0, 0)`.
- **Sector Progression**: Each sector sets a deterministic kill quota (`targetKills`), enemy HP/speed curves, pack size, and Sector Boss spawns (every 3rd and 5th sector starting at Sector 3). Clearing a sector repairs `+1 HP`, magnetizes active XP gems, awards a sector bonus, and advances to the next sector.

### E. Slice & Balance (`src/game/sliceEngine.ts`)
- **18 Shape Archetypes (`SLICE_CATALOG_COUNT = 18`)**: Combines regular polygons (`makeRegularPolygon`), randomized convex hulls (`makeConvexHull`), and multi-part compound foods/objects jittered by the run's `mulberry32` PRNG.
- **Slicing Invariant**: Every cut evaluates exact signed-area clipping (`clipConvexByHalfPlane`) across all `SubPoly` parts.

### F. Orbit Snap (`src/game/prng.ts` & `src/game/engine.ts`)
- Planet `0` and Planet `1+` randomize initial orbital radius, horizontal offset, rotation direction, angular speed, and early special types (`spinner`, `drifter`, `booster`, `unstable`) directly from the run's PRNG so openings are never identical across runs.

### G. Cross-Game Stage Specs (`generateStageSpecForGame`)
- Produces `{ game, stageIndex, seed, difficulty, biomeIndex, modifier }` for the remaining games (`orbit`, `stack`, `merge`, `slice`, `carrom`, `ludo`, `classic_ludo`).

---

## 5. Creator Workshop & UGC Auto-Generation (`src/game/golfUgc.ts`, `src/game/arcadeUgc.ts`)

User-created Pocket Golf courses reuse `GolfLevel` and run inside `PocketGolfEngine.startCustomHole(level, options)`:
- Encoded into `?golf_ugc=<base64url>` via `encodeGolfUgcParam` / `decodeGolfUgcFromUrl`.
- Creators must pass `Test & Verify` (`verifyMode`) before `Copy Share Link` unlocks.
- **Auto-Generate (`generateRandomGolfCourse`)**: Draws a randomized verified-reachable hole from `generateGolfLevel`, sanitizes zones (`sand`/`boost`) to match the serializer schema, and populates a fresh unverified draft.

For the 9 Creator Workshop games (`ricochet`, `horde`, `carrom`, `orbit`, `slice`, `classic_ludo`, `ludo`, `merge`, `stack` — `flip` excluded), `generateRandomUgc(game, author)` produces playable unverified drafts on demand:
- **Tier 1 (`ricochet`, `horde`)**: Calls `generateRicochetLevel` / `generateHordeLevel` with a fresh random seed and archetype index, clamping counts and coordinates to studio editor limits.
- **Tier 2 (`carrom`, `orbit`, `slice`)**: Uses constrained non-overlapping disc placement (`carrom`), `createPlanetGenerator(seed)` (`orbit`), and jittered polar hull construction via `computeConvexHull` (`slice`).
- **Tier 3 (`classic_ludo`, `ludo`, `merge`, `stack`)**: Generates balanced House Rule mixes and calibrated physics/target presets.

---

## 6. How Dev Agents Should Add New Content or Games

1. **Adding a New Pocket Golf Archetype or Flip Obstacle**:
   - Extend `GolfLevel` / `FlipLevel` types in `src/game/levelGenerator.ts` with optional fields so existing serialized/UGC payloads remain backward-compatible.
   - Update `isHoleReachable()` (for Golf) or `minGap` checks (for Flip) before exporting.
   - Run `npx tsx scripts/generate-year-levels.ts --days 365` to confirm 0 runtime errors across all generated stages.
2. **Adding a New Game to the Generator Suite**:
   - Write a pure deterministic `generate<Game>Level(seed: number, stageIndex: number)` function using `mulberry32` and add it to `YearDayLevelPack` and `generateDayLevelPack()` in `src/game/levelGenerator.ts`.
   - Add its modifier pool to `MODIFIERS[game]` and update console summary counters in `scripts/generate-year-levels.ts`.
3. **Verifying After Generator Edits**:
   - Run `npx tsx scripts/generate-year-levels.ts --days 365 --stages 5` to benchmark generation speed and validate all stages.
   - Run TypeScript compilation and linting (`npm run build` / `npm run lint`).
