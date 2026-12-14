# gamepad.win — Platform Updates, Game Catalog & Scripts Guide

This document gives dev agents and maintainers a complete overview of all platform updates, newly added games, bug fixes, and exact commands/APIs for generating levels across every game.

---

## 1. Summary of Recent Updates & New Games

`gamepad.win` expanded from its original arcade prototype into an **11-game deterministic arcade & tabletop platform**:

| # | Game ID | Title | What Changed / Added |
|---|---------|-------|----------------------|
| 01 | `slice` | **Slice & Balance** | Enriched from a handful of static shapes to **18 procedural & compound shapes** (`makeRegularPolygon`, `makeConvexHull`, multi-part platters) with randomized jitter per seed. |
| 02 | `merge` | **Snack Drop** | Rigid-body jar merge game (`🫐` → `👑`) with Daily, Endless, vs Bot 1v1, and 4 unlockable jar skins. |
| 03 | `orbit` | **Orbit Snap** | Updated `createPlanetGenerator()` (`src/game/prng.ts`) so Planet `0` and Planet `1+` randomize orbital radii, horizontal positions, spin direction, angular speed, and early planet types (`spinner`, `drifter`, `booster`, `unstable`) on every play. |
| 04 | `horde` | **Tiny Horde** | Fixed short-run pacing bugs and upgraded to **45 distinct procedural sectors** (`TOTAL_HORDE_ARCHETYPES = 45`) across 4 space biomes (`orbital_dock`, `nebula_rift`, `magma_core`, `cryo_sector`), parallax starfields/nebulae/station ribs, obstacle pillars, and fire-rate boost beacons. |
| 05 | `ricochet` | **Ricochet Shot** | **New game** (swapped out `Signal Zero`). Bank-shot tactical laser puzzle with steel walls, shatterable glass panes, explosive barrels, armored targets, and 3-bounce Endless sight boosts. |
| 06 | `stack` | **Stack & Crush** | Precision timing tower builder with atmospheric altitude backdrops, overhang debris, and 5th-floor Crush streaks. |
| 07 | `flip` | **Flip & Stick** | Procedural gravity-flip corridor runner with patrolling saws, vacuums, pulsed lasers, coin lines, and 4 neon/cyber/magma/mint biomes. |
| 08 | `golf` | **Pocket Golf** | Expanded to **36 distinct hole archetypes** (`TOTAL_GOLF_ARCHETYPES = 36`), layered stage scenery (bunkers, fairways, animated water/ice/sand zones, portals, rotating windmills), solvability validator (`isHoleReachable`), and full **Pocket Golf Course Maker** UGC (`src/components/GolfMakerModal.tsx`, `?golf_ugc=...`). |
| 09 | `carrom` | **Carrom Strike** | **New game** featuring baseline striker placement (direct baseline tap/drag + raised slider tray with 2px collision clearance), Queen cover rules, striker scratch protection (striker resets safely instead of permanently potting), and turn-by-turn Bot AI in 1v1 Duel. |
| 10 | `ludo` | **Turbo Ludo** | Kept intact as the fast-paced 2-pawn / 28-tile arcade Ludo sprint (`1v1` vs Bot, Daily, Endless). |
| 11 | `classic_ludo` | **Classic Ludo** | **New separate traditional Ludo game**: full 15×15 board, 4 tokens per seat, 52-cell track, 8 safe star tiles, roll-6 yard exit, exact home arrival, three-6s turn pass, capture bonus roll, friendly stack safety, `1v1`, `2v2 Teams`, `3P`, `4P` setup (`ClassicLudoSetupModal.tsx`), Computer Bots + Pass & Play toggles, async friend duel links (`?duel=...`), and 4 tabletop color editions (`royal_parchment`, `midnight_velvet`, `emerald_club`, `imperial_gold`). |

### Key Engine & Bug Fixes Completed
- **Removed `Signal Zero`**: Replaced cleanly by **Ricochet Shot** (`ricochet`).
- **Carrom Strike Controls & Rules (`src/game/carromEngine.ts`)**:
  - Direct baseline tap/drag placement plus raised bottom slider tray with automatic disc-clearance snapping.
  - Striker fouls reset the striker back to the baseline without removing it from play (`d.kind === 'striker'` is never permanently potted).
- **Tiny Horde Run Length & Polish (`src/game/hordeEngine.ts`, `src/game/levelGenerator.ts`)**:
  - Fixed premature deaths and short runs; added 45 distinct named sectors (`SECTOR_NAMES`) that scale continuously (`Mk.2+`) in Endless runs.
- **Classic Ludo Palette Polish (`src/game/classicLudoEngine.ts`)**:
  - Upgraded board cabinet frames, alternating linen track tiles, champagne star cells, contrast-safe Yellow/Red/Green/Blue seat palettes, and 3D radial-gradient tokens.

---

## 2. Level Generation Scripts & Usage

### A. Multi-Year Batch Generator Script (`scripts/generate-year-levels.ts`)

Generates and validates deterministic Daily level packs across all **11 games** using `tsx` (no compilation required):

```bash
# Default: 365 days × 5 stages across all 11 games (20,075 total stages/specs)
npx tsx scripts/generate-year-levels.ts

# Custom day count, stages per game, calendar year, and JSON export path
npx tsx scripts/generate-year-levels.ts --days 365 --stages 5 --year 2026 --out /tmp/year-levels-2026.json

# Export a 2-year offline content bundle (730 days)
npx tsx scripts/generate-year-levels.ts --days 730 --stages 5 --year 2026 --out ./dist/year-pack.json
```

#### CLI Flags
| Flag | Default | Purpose |
|------|---------|---------|
| `--days` | `365` | Number of consecutive UTC calendar days starting Jan 1 of `--year`. |
| `--stages` | `5` | Number of stages/holes/sectors generated per game per day. |
| `--year` | `2026` | Starting calendar year used by `getDateStringFromDayOffset(year, dayOffset)`. |
| `--out` | *(none)* | Optional output JSON file path (`YearDayLevelPack[]`). Parent directories are created automatically. |

#### Verified Script Output (365 days × 5 stages)
- **Flip & Stick stages**: `1,825`
- **Pocket Golf holes**: `1,825` (`36` distinct hole archetypes)
- **Ricochet Shot stages**: `1,825`
- **Tiny Horde sectors**: `1,825` (`45` sector archetypes)
- **Other 7 games specs** (`orbit`, `stack`, `merge`, `slice`, `carrom`, `ludo`, `classic_ludo`): `12,775`
- **Total generated stages/specs**: `20,075`

---

### B. Programmatic Generator API (`src/game/levelGenerator.ts` & `src/game/prng.ts`)

Dev agents can import generators directly in TypeScript/Node scripts or browser engines:

| Function / Constant | Source File | Description |
|---------------------|-------------|-------------|
| `getDailyGameSeed(dateStr, game)` | `src/game/levelGenerator.ts` | Computes `hashString(\`gamepad-win:${dateStr}:${game}\`)` used identically by live game engines and offline export scripts. |
| `generateFlipLevel(seed, stageIndex)` | `src/game/levelGenerator.ts` | Returns a verified `FlipLevel` (biome, corridor bounds, speed, solvable `minGap`-checked obstacles, coin arcs). |
| `generateGolfLevel(seed, holeIndex)` | `src/game/levelGenerator.ts` | Returns a `GolfLevel` cycling `TOTAL_GOLF_ARCHETYPES = 36` layouts; runs `isHoleReachable()` trajectory checks before returning. |
| `generateRicochetLevel(seed, stageIndex)` | `src/game/levelGenerator.ts` | Returns a `RicochetLevel` with steel/glass walls, explosive barrels, and armored targets. |
| `generateHordeLevel(seed, levelIndex)` | `src/game/levelGenerator.ts` | Returns a `HordeLevel` cycling `TOTAL_HORDE_ARCHETYPES = 45` sectors, obstacle pillars/beacons, kill quota, and boss schedule. |
| `generateStageSpecForGame(game, seed, stageIndex)` | `src/game/levelGenerator.ts` | Returns a normalized `GenericStageSpec` (`seed`, `difficulty`, `biomeIndex`, `modifier`) for any `GameId`. |
| `generateDayLevelPack(dateStr, stagesPerGame)` | `src/game/levelGenerator.ts` | Generates a single UTC day's full `YearDayLevelPack` across all 11 games. |
| `generateYearLevelPack(days, startYear, stagesPerGame)` | `src/game/levelGenerator.ts` | Generates `N` consecutive days of packs (used by `scripts/generate-year-levels.ts`). |
| `createPlanetGenerator(seed)` | `src/game/prng.ts` | Stateful deterministic planet generator for **Orbit Snap** with randomized openings. |
| `createObjectCatalog(rng)` | `src/game/sliceEngine.ts` | Generates 18 randomized/compound polygon objects for **Slice & Balance**. |

---

## 3. Build, Lint & Verification Commands

Run these after modifying engines, generators, or scripts:

```bash
# 1. Verify level generation across 365 days without runtime errors
npx tsx scripts/generate-year-levels.ts --days 365 --stages 5

# 2. TypeScript strict type-checking (src + scripts)
npm run lint

# 3. Production bundle build
npm run build
```

---

## 4. Creator Workshop & Custom UGC System

Custom UGC creation, **Auto-Generate (Randomize)**, **Test & Verify**, **Local Libraries**, **Shareable URL Links**, and **Remix** are live across **10 games** (Flip & Stick `flip` is intentionally excluded per scope):

- **Pocket Golf (`golf`)**: Dedicated **Course Maker** (`src/components/GolfMakerModal.tsx`, `src/game/golfUgc.ts`, `?golf_ugc=...`).
  - **Auto-Generate (`generateRandomGolfCourse`)**: Draws from `generateGolfLevel` across all 36 archetypes with randomized seed, biome, par target, title, and normalized UGC-compatible obstacles (`walls`, `rails`, `bumpers`, `sand`/`boost` zones, `portals`).
- **Unified Creator Workshop (`src/game/arcadeUgc.ts`, `?ugc=...`)**:
  - **Auto-Generate (`generateRandomUgc(game, author)`)**: Wired directly to the **Auto-Generate** button inside `SpatialUgcModal.tsx` and `RulesUgcModal.tsx`. Generates a fresh unverified draft with a new ID and curated random title so players can immediately test, edit, verify, and share without overwriting previously saved creations:
  - **Tier 1 · Spatial Level Makers (`src/components/SpatialUgcModal.tsx`)**:
    - `ricochet` (**Puzzle Maker**): places steel/glass walls, explosive barrels, bots/armored bots, emitter position, shot budget `2..8`. **Auto-Generate** invokes `generateRicochetLevel(seed, stageIndex)`.
    - `horde` (**Sector Architect**): places cover pillars & fire-rate beacons, biome, kill quota `10..40`, boss toggle. **Auto-Generate** invokes `generateHordeLevel(seed, levelIndex)` across all 45 named sector archetypes.
  - **Tier 2 · Physics & Trickshot Builders (`src/components/SpatialUgcModal.tsx`)**:
    - `carrom` (**Trickshot Maker**): places white coins, dark coins, and Red Queen + shot limit `2..12`. **Auto-Generate** uses pocket-safe, non-overlapping constrained disc placement (`>= 28px` clearance) scaled to shot budget.
    - `orbit` (**Constellation Editor**): places 4–12 custom planets, types (`anchor | spinner | drifter | unstable | booster`), orbit radii & spin direction. **Auto-Generate** calls `createPlanetGenerator(seed)` for reachable orbital hop spacing inside blueprint bounds.
    - `slice` (**Shape Studio**): interactive convex polygon vertex editor (`computeConvexHull`), presets, target `%` (`20..80`), and spin speed. **Auto-Generate** builds 5–8 jittered polar vertices passed through `computeConvexHull`, plus randomized target `%` and spin speed.
  - **Tier 3 · House Rules & Challenge Designers (`src/components/RulesUgcModal.tsx`)**:
    - `classic_ludo` & `ludo` (**House Rules Lab**): match format + 5 mutator toggles (Pre-Deployed Opener, Twin-Die Roll, Extra Safe Stars, Capture Unlocks Home, Fast/Turbo Tempo). **Auto-Generate** selects balanced randomized 2–4 mutator mixes (plus match format for Classic Ludo).
    - `merge` (**Challenge Designer**): Gravity scale, bounciness, starting jar clutter, max drop tier, and target score. **Auto-Generate** pairs physics tweaks with clutter-aware target scores (`800..2200`).
    - `stack` (**Challenge Designer**): Base width, swing speed multiplier, Crush streak threshold, and target floors. **Auto-Generate** balances slab width (`110..220px`) against safe swing speeds and floor goals (`8..22`).
- **Additional Docs**:
  - [`LEVEL_GENERATION_GUIDE.md`](./LEVEL_GENERATION_GUIDE.md) — Detailed schemas, seeding constants, and solvability invariants.
  - [`PLATFORM_AND_MONETIZATION.md`](./PLATFORM_AND_MONETIZATION.md) — Coin economy, ad hooks, duel serialization, and 11-game catalog.

---

## 5. Production Monorepo Unification (`AlamiaSoft/crickame.com@main`)

This AI Studio workspace is aligned 1-for-1 to **`AlamiaSoft/crickame.com@main`** (baseline commit `7ef7bb3`, including Sprint 13 refactors, Sprint 14 `runToken` anti-cheat, D1 Community UGC gallery, `GamepadRoomDO` live board multiplayer, and the Orbit Snap studio audio prototype):

### Drop-In Sync Boundary
| Workspace Path | Production Monorepo Path | Sync Rule |
|----------------|--------------------------|-----------|
| `src/arcade-suite/**` | `apps/web/src/arcade-suite/**` | **1-for-1 drop-in copy** (zero manual edits needed) |
| `public/assets/gamepad-logo.webp` | `apps/web/public/assets/gamepad-logo.webp` | Shared static brand asset |
| `src/services/*` | *(Preview shim only — DO NOT overwrite prod)* | Mirrors exact TS contracts of `apps/web/src/services/{ad-network,platform-entitlements,platform-state,score-reporter,storage,ugc-cloud}.ts` locally in AI Studio |
| `src/lib/game-engine-shim.ts` | *(Preview shim only — DO NOT overwrite prod)* | Aliased to `@crickiq/game-engine` in `vite.config.ts` / `tsconfig.json`; mirrors `packages/game-engine/src/juice/audio.ts` ear-safe master bus |

### External Monorepo Touchpoints (Only Needed When Adding a Brand-New Game)
All bug fixes, game polish, Creator Studio upgrades, and per-game audio overhauls live completely inside `src/arcade-suite/`. Only when introducing a **brand-new Game ID** must the local dev agent also register the new slug in 4 monorepo files:
1. `packages/game-engine/src/game-catalog.ts` — catalog metadata, route, category, and icon key.
2. `packages/game-engine/src/scoring-sot.ts` — max score bounds, star thresholds, and `ARCADE_GAME_IDS`.
3. `apps/web/src/routes.ts` — canonical `/arcade/<slug>` or `/board/<slug>` route mapping to `arcade-play.html`.
4. `workers/api/src/wallet.ts` — default unlocked/equipped cosmetic IDs in D1.

---

## 6. Phase 1 Branch Handoff — Standardized HUD, Mobile Viewport & Text-Light Polish

All Phase 1 changes are strictly contained inside `src/arcade-suite/` so Antigravity IDE can drop `src/arcade-suite/` straight into `apps/web/src/arcade-suite/` on a review branch with **zero external contract changes**.

### Changed / Added Files (`src/arcade-suite/`)
| File | What Changed |
|------|--------------|
| `src/arcade-suite/game/standardHud.ts` *(new)* | Normalizes all 11 engine HUD snapshots into one `StandardHudModel` (`score`, icon+number `stage`, visual shot `pips`, `lives`, `streak`, `turn`, `shield`, `progressRatio`, `dangerRatio`, `compactStatus`). |
| `src/arcade-suite/components/GameHUD.tsx` | Replaced 11 verbose inline text templates and the wide gameplay brand logo with one compact, non-overlapping safe-area header (`shrink-0`) + slim compositor-only progress/danger rail (`scaleX`). |
| `src/arcade-suite/components/ArcadeControlBar.tsx` | Replaced long instructional sentences with compact animated visual gesture cues (`ArcadeGestureCue` — icon + 2–3 word verb) and moved the toolbar into a non-overlapping safe-area bottom dock (`shrink-0`). |
| `src/arcade-suite/App.tsx` | Converted gameplay `<main>` to a true `h-[100dvh] flex flex-col overflow-hidden` safe-area viewport: top `<GameHUD />`, unobstructed `flex-1 min-h-0` `<canvas>` playfield with `<ArcadeGestureCue />`, and bottom `<ArcadeControlBar />` dock. |
| `src/arcade-suite/game/engineMount.ts` | Added a rAF-throttled `ResizeObserver` on `canvas.parentElement ?? canvas` inside `attachLifecycle()` so all 11 engines refit immediately whenever the bottom dock toggles or mobile browser chrome resizes. |
| `src/arcade-suite/game/hordeEngine.ts` | Fixed virtual joystick pointer coordinates (`clientX - rect.left`, `clientY - rect.top`) so touch steering aligns 1:1 inside the flex canvas container. |
| `src/arcade-suite/components/PauseOverlay.tsx` | Streamlined into a visual tabular-score pause card with concise controls. |
| `src/arcade-suite/components/GameOverModal.tsx` | Unified all 11 game-over stat grids into a compact, scannable visual scorecard while preserving duel banners, `ShareDuelActions`, and the `coinCapReached` upsell banner. |
| `src/arcade-suite/components/HubView.tsx` | Tightened mobile hero/card spacing and replaced multi-sentence card paragraphs with crisp 1-line arcade taglines. |

---

## 7. Phase 2 Branch Handoff — `GameSpecV1`, Unified Runtime & Provider-Agnostic AI Game Builder

Phase 2 establishes the declarative **`GameSpecV1`** architecture, a **6-mechanic 60fps Canvas runtime**, a **canonical Engine Registry** across all 11 built-in games, and an **Admin-configurable, provider-agnostic AI Game Builder** (never hardwired to one LLM).

### Frontend Drop-In Files (`src/arcade-suite/`)
| File | Role |
|------|------|
| `src/arcade-suite/game/gameSpec.ts` | `GameSpecV1` declarative schema, strict untrusted-input sanitizer (`validateAndNormalizeGameSpec`), 4 starter presets, offline template compiler, local Creator Library, and `?game_spec=...` URL sharing. |
| `src/arcade-suite/game/engineRegistry.ts` | Canonical `ARCADE_ENGINE_REGISTRY` unifying metadata, input models, HUD icons, and `GameSpecV1` mechanic families across all 11 existing games. |
| `src/arcade-suite/game/gameSpecEngine.ts` | Deterministic 60fps `GameSpecRuntime` supporting 6 playable mechanics (`dodge_collect`, `lane_runner`, `brick_breaker`, `arena_shooter`, `tap_fly`, `target_flick`) with touch, mouse, and keyboard input. |
| `src/arcade-suite/game/aiBuilderClient.ts` | Typed browser client calling `/api/ai-builder/*` and `/api/admin/*` with in-memory Bearer auth. |
| `src/arcade-suite/components/AiGameBuilderModal.tsx` | No-code natural-language AI Game Builder + iterative refinement + zero-code sliders + live playable preview + Instant Template mode + share/save library. |
| `src/arcade-suite/components/GameSpecPlayOverlay.tsx` | Full-screen runner for any `GameSpecV1` using Phase 1's standardized HUD and safe-area flex playfield. |
| `src/arcade-suite/components/AdminAiConfigModal.tsx` | Protected Admin UI to switch provider (`gemini`, `openai`, `anthropic`, `openrouter`, `openai_compatible`), model ID, SSRF-allowlisted gateway URL, and server secret env var binding + live connection test. |

### Backend API Contract (`server.ts`, `server/aiProvider.ts`, `server/adminAuth.ts`)
Antigravity IDE can map these exact 6 JSON endpoints into `workers/api` (storing `AiProviderConfig` in D1 and reading keys from Cloudflare Worker Secrets):
- `GET /api/ai-builder/config` — Public active provider/model + `keyConfigured` boolean (never exposes secrets).
- `POST /api/ai-builder/generate` — Calls active configured provider (`@google/genai`, OpenAI, Anthropic, OpenRouter, or allowlisted OpenAI-compatible gateway) and validates JSON via `validateAndNormalizeGameSpec`.
- `GET /api/admin/auth/status`, `POST /api/admin/auth/claim`, `POST /api/admin/auth/login`, `POST /api/admin/auth/logout` — Server-verified Admin passcode auth (`ADMIN_PASSCODE` env var or first-run `scrypt` claim).
- `GET /api/admin/ai-config`, `POST /api/admin/ai-config`, `POST /api/admin/ai-config/test` — Bearer-authenticated provider configuration and live latency test.


