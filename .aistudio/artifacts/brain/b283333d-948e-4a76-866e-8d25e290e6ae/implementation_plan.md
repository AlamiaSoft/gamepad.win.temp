# AI Game Builder Studio — Full DAG Roadmap & Milestone 1 Plan

A structured, dependency-ordered roadmap (DAG) that resolves every current limitation of the AI Game Builder—starting with **Milestone 1: Real-Time Split-Pane Studio UI/UX + Procedural Biome/Genre Audio Engine**—and progressing cleanly through **Cloudflare D1 persistence & sharing**, **real gameplay rules/power-ups**, **richer procedural worlds**, **level authoring**, and **new genres**.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> **Execution Scope on Approval**: Clicking **Proceed** will immediately build **Milestone 1 (Real-Time Split-Pane Studio + Procedural World/Genre Audio Engine)** end-to-end and verify it live. Milestones 2 through 6 are architected in the DAG below with clean interfaces so we can execute them sequentially—one milestone per review cycle—without refactoring earlier work.

- **Confirmed — Milestone 1 Priority**: Real-Time Split-Pane Builder UI/UX paired with a studio-grade Procedural Web Audio Engine that upgrades our existing lookahead sequencer across every world and genre.
- **Confirmed — Audio Strategy**: Zero-latency **Procedural Web Audio synthesizer per world & genre** (adaptive multi-track music loops, layered SFX, automatic SFX-to-music ducking, ear-safe master bus, and tab-visibility pause).
- **Confirmed — Right-Pane Live Preview**: **Playable live preview gated by an explicit "Apply & Preview" button**—left-pane edits stage cleanly in a draft without firing automatic API calls or jarring mid-edit resets; clicking **Apply & Preview** updates the live right-pane canvas in `<16ms` with zero API cost, while **AI Ideas** and **Polish with AI** only call the LLM when explicitly clicked.
- **Confirmed — Future Premium Audio Tier**: Procedural Web Audio is the default zero-cost engine; the `GameSpec.audio` schema includes forward-compatible hooks for future curated loops or AI-generated soundtracks gated behind a **Gold Creator Pass** subscription.
- **Confirmed — Cloud Persistence & Deployment**: **Cloudflare Workers + D1** database schema, REST API contract, migration scripts, and an Antigravity IDE deployment guide (scheduled cleanly as Milestone 2, with local Express parity so preview and production share one API contract).
- **Open Choice — Milestone 1 Scope Boundary**: By default, clicking **Proceed** builds **Milestone 1** completely and prepares the clean storage/audio hooks for Milestone 2. Let me know via **Revise** if you want Milestone 2's Cloudflare D1 schema + migration SQL + Antigravity deployment guide bundled directly into the first build pass as well.

---

## 1. Overview & Core Concept

### What It Does
Transforms the AI Game Builder from a form-then-wait modal into a **live interactive Game Director Studio**. On the left pane, creators configure worlds, controls, cast, twists, pacing, and audio (or write natural-language prompts). On the right pane, the playable game canvas, HUD, biome backdrop, sprites, and themed soundtrack update **in real time** as choices are made—then one click on **Build / Polish with AI** elevates the live draft with custom AI-designed Vector Rigs, bespoke rules, and verified balance.

### Target Audience
- **Everyday Players & Creators**: Want instant, joyful visual and musical feedback while inventing games on desktop or mobile without writing code or hitting broken outputs.
- **Platform Operators & Antigravity Engineers**: Need clean modular boundaries, deterministic safety guarantees (zero untrusted AI code), and drop-in Cloudflare Workers + D1 persistence scripts for production rollout.

### Complete DAG Roadmap (Resolving All Limitations One by One)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  M1: REAL-TIME SPLIT-PANE STUDIO + PROCEDURAL WORLD/GENRE AUDIO  [COMPLETED] │
│  • Left Director Pane ↔ Right Live Playable Canvas (Apply & Preview gated)   │
│  • Generalized Lookahead Music Sequencer + Layered SFX across all 10 worlds │
│  • Clean Studio UI/UX, Audio Audition Strip, Undo & On-Demand AI Polish     │
└──────────────────────────┬─────────────────────────────┬─────────────────────┘
                           │                             │
                           ▼                             ▼
┌─────────────────────────────────────────┐   ┌────────────────────────────────┐
│  M2: CLOUDFLARE D1 + ASSET EXPORT/SEED  │   │ M3: RULE/EVENT ENGINE & CAST   │
│  • Left-pane Export/Import for full     │   │ • Declarative When X → Do Y    │
│    games AND modular assets (worlds,    │   │   triggers (freeze, flip, rage)│
│    sprites/rigs, backgrounds, audio)    │   │ • Real power-ups (shield,      │
│  • System & Community Template seeding  │   │   magnet, slow-mo) & 2nd enemy │
│  • D1 SQL (arcade_games + arcade_assets)│   └───────────────┬────────────────┘
│  • Antigravity CF + D1 deploy runbook   │                   │
└──────────────────────────┬──────────────┘                   │
                           │                  ┌───────────────┴────────────────┐
                           │                  ▼                                ▼
                           │   ┌──────────────────────────┐  ┌──────────────────────────┐
                           │   │ M4: ASSET WORKSHOP,      │  │ M5: LEVEL AUTHORING &    │
                           │   │     BIOMES & BOT TESTER  │  │     CAMPAIGN PROGRESSION │
                           │   │ • Remix/create worlds,   │  │ • Multi-stage level      │
                           │   │   backgrounds, rigs &    │  │   templates & checkpoints│
                           │   │   custom synth patches   │  │ • Direct click-to-edit   │
                           │   │ • Procedural biomes      │  │   maze walls & platforms │
                           │   │ • Headless bot playtest  │  │ • Boss wave finale loop  │
                           │   └──────────────┬───────────┘  └──────────────┬───────────┘
                           │                  │                             │
                           └──────────────────┼──────────────┬──────────────┘
                                              ▼              ▼
                               ┌──────────────────────────────────────────┐
                               │ M6: GENRE EXPANSION PACK (V3 RUNTIMES)   │
                               │ • Grid Puzzle (Match-3 / Sokoban)        │
                               │ • Lane / Path Tower Defense              │
                               │ • Top-Down Adventure / Mini-RPG          │
                               └──────────────────────────────────────────┘
```

### Dependency Rationale (Why This DAG Order)
1. **M1 first** establishes the real-time studio UX and unified audio foundation that *every* future milestone plugs into.
2. **M2 & M3 can run in parallel or back-to-back** because D1 persistence stores versioned `GameSpec` JSON blobs, while the Rule Engine extends the `GameSpec` schema backward-compatibly (`schemaVersion: 2`).
3. **M4 & M5 depend on M3** because procedural custom biomes, boss waves, and interactive canvas editing need multi-entity definitions and rule hooks in place.
4. **M6 sits at the leaf** so newly added genres automatically inherit real-time studio preview, biome audio, D1 cloud saving/sharing, rule triggers, and playability verification from day one.

---

## 2. User Experience & Visual Design (Milestone 1 Focus)

### Key User Flows (Controlled Split-Pane Studio)
1. **Instant Live Stage on Open**: Opening the Studio displays a balanced two-pane desktop layout—**Left Director Rail (~42%)** and **Right Live Playable Stage (~58%)**. The canvas is immediately alive and playable with the active world, hero, enemies, and unobtrusive top HUD strip.
2. **Staged Step-by-Step Editing + Explicit "Apply & Preview"**:
   - **Step 1 — World**: Pick **Ocean**, **Meadow**, **City**, **Volcano**, or type a custom world.
   - **Step 2 — Style & Controls**: Pick **Tile Maze**, **2D Road Racer**, **Platformer**, or **Sky Dodge**.
   - **Step 3 — Cast & Goal**: Pick or type Hero, Enemy, and Goal—with an explicit **AI Ideas** button if you want LLM suggestions (never auto-fired on step changes).
   - **Step 4 — Twist, Audio & Pacing**: Tune Pacing, Lives, Maze Size / Race Distance, and **Soundtrack Mood**.
   - **Apply & Preview (Zero API Calls)**: Whenever left-pane choices differ from the right-pane stage, an unobtrusive **"Pending changes"** indicator lights up the **Apply & Preview** button. Clicking it synthesizes and verifies the updated playable draft on the right canvas in `<16ms` with zero LLM calls, letting you test world, controls, sprites, HUD, and themed soundtrack at any step before committing to AI polish.
3. **Polish with AI vs. Instant Draft**: Clicking **Polish with AI** is strictly user-triggered—calling the configured LLM to refine custom Vector Rigs, creative naming, and tuning while preserving one-click **Undo** history.
4. **Quick Prompt & Iterative Tweak Mode**: Creators can switch tabs to type natural-language requests (*"Build a duck maze"*, *"Make the police faster and switch music to turbo synthwave"*) with explicit **Build New Game** and **Tweak Current** actions.
5. **Responsive Mobile Behavior**: Below `lg` breakpoint, the Studio uses a clean segmented switcher (**Design** / **Live Preview**) so mobile creators never suffer cramped split screens, while keeping fixed chrome under 15% of viewport height and touch controls $\ge 44\text{px}$.

### Visual Identity & Theme
- **Aesthetic Direction**: Modern **Pro Creative Arcade Studio**—clean, focused dark slate engineering surface on the left so the vibrant, illuminated game canvas on the right is the unmistakable single visual anchor.
- **Color Palette (60-30-10 Discipline)**:
  - **60% Neutral Studio Canvas**: Deep slate (`#090D16` / `--background`) keeping zero visual distraction around the game viewport.
  - **30% Structural Surfaces**: Subtle cool slate panels (`#111827` / `--surface`) separated by crisp `1px` hairline borders (`#1F2937`)—strictly single-elevation depth, no nested cards-within-cards, and no thick left accent stripes.
  - **10% High-Intent Accent**: Focused Electric Cyan (`#06B6D4`) for primary build CTAs and active step selection, paired with semantic Emerald (`#10B981`) for verified status and Amber (`#F59E0B`) for nitro/audio highlights (always paired with explicit text labels, never color-only).
- **Typography & Hierarchy**:
  - **Display & Headings**: `Plus Jakarta Sans` (SemiBold 600 / Bold 700, `text-wrap: balance`, natural title case—no all-caps shouting, no `//` code-comment headers).
  - **Body & Controls**: `Plus Jakarta Sans` (13px–15px, single-line controls with `whitespace-nowrap shrink-0`).
  - **HUD & Sliders**: `JetBrains Mono` with `tabular-nums` so live score, speed (`km/h`), BPM, and progress bars never jitter.
- **Zero-Pill Metadata Discipline**:
  - Replace pill badge clusters (e.g., world tags, engine badges, AI provider chips) with clean unboxed metadata lines separated by subtle `·` dividers (e.g., `City · 2D Road Racer · 132 BPM`).
  - Keep interactive step buttons, segmented tabs, and selection grids as crisp rectangular controls with clean active borders.
- **Audio & Stage Toolbar (Right Pane)**:
  - Compact single-row top bar above the canvas: Game Title + quiet metadata on the left; **Soundtrack Mute/Audition**, **Reset**, **Undo**, **Save**, and **Play Fullscreen** icon/text controls on the right.
  - Unobtrusive HUD bar rendered cleanly above/outside active gameplay lanes; contextual mobile touch controls docked cleanly below the canvas.

### Interactive Feedback & Motion
- **Routine Selection Feedback ($\le 150\text{ms}$)**: Instant `<16ms` canvas hot-swap on left-pane edits with a subtle `opacity`/`transform` stage pulse so the user visually notices what changed.
- **AI Polish Loading State**: Subtle non-blocking shimmer ribbon on the stage header while the existing live preview stays visible—never blanking out the canvas.
- **Error & Empty States**: Inline actionable error callout if an AI provider fails (with instant fallback to the already-working live draft), plus clean empty state for the Saved Games drawer.

---

## 3. Key Product Decisions & Trade-Offs

### Decision 1: Explicit "Apply & Preview" Draft Gate + On-Demand AI Polish
- **Chosen Approach**: Stage left-pane wizard selections in a clean draft state with zero background API calls; expose an explicit **Apply & Preview** button that synthesizes, verifies, and mounts the updated playable game on the right stage in `<16ms` locally. Reserve all LLM API calls strictly for explicit **AI Ideas**, **Build New Game**, **Tweak Current**, or **Polish with AI** clicks.
- **Why**: Gives creators full control over when the live preview refreshes, prevents unintended canvas resets mid-playtest, and eliminates redundant LLM API calls and token burn.
- **Alternatives Considered**: Auto-calling APIs on step transitions or auto-rebuilding on every click (wasteful API usage and disruptive mid-edit refreshes).

### Decision 2: Generalized Procedural Web Audio Architecture (With Future Gold Creator Pass Hooks)
- **Chosen Approach**: Extract and generalize the proven lookahead sequencer, stereo algorithmic room reverb, noise percussion buffer, SFX-to-music ducking, and ear-safe master bus currently hardcoded inside Orbit Snap into a reusable **World & Genre Procedural Audio Engine** controlled by a declarative `audio` block in `GameSpec`. Include optional forward-compatible tier fields (`audioTier`, `customTrackUrl`) so future curated audio packs or AI-generated soundtracks can plug in cleanly later.
- **Why**: Gives every AI-built game and existing arcade game studio-grade, zero-latency, zero-marginal-cost adaptive music + layered SFX matched to its world immediately, while keeping a clean monetization path for a future **Gold Creator Pass** subscription to cover high-cost AI music or hosted studio audio loops.
- **Alternatives Considered**: Launching directly with hosted MP3 packs or AI-generated audio per game (deferred to a future Gold Creator Pass tier so unit economics stay sustainable).

### Decision 3: Cloudflare D1 + Workers Parity & Modular Game/Asset Remix Pipeline (Milestone 2)
- **Chosen Approach**: Treat both **complete games** (`.gamespec.json`) and **individual game elements** (`.arcade-asset.json` for worlds/backgrounds, actor sprites & Vector Rigs, procedural audio/music patches, and rule packs) as first-class, customizable, exportable, and remixable units. Pair Left-Pane Save & Export + Library Import with a storage-agnostic REST contract (`/api/games/*` and `/api/assets/*`) backed by normalized Cloudflare D1 tables (`arcade_games`, `arcade_game_versions`, `arcade_assets`) supporting `template_kind` (`'user' | 'community' | 'system'`). Locally in preview, Express serves the exact same API contract so UI code requires zero changes between preview and Cloudflare production.
- **Why**: Empowers creators to customize, fork, and remix every single building block—recoloring or reshaping an existing sprite, tweaking a world's sky/parallax palette, or crafting a new procedural synth patch—and save/export it locally or promote it into D1 as a system or community asset reusable across future games.

### Decision 4: Declarative Rule/Event Graph for Future Twists (Milestone 3 Architecture)
- **Chosen Approach**: Extend `GameSpec` with a bounded, safe array of declarative trigger rules (`{ when: 'on_collect' | 'on_streak' | 'every_n_sec' | 'on_near_miss', effect: 'freeze_hazards' | 'grant_shield' | 'speed_surge' | 'flip_gravity' | 'magnet_pull', durationSec }`) evaluated deterministically inside the runtime loop—still with **zero** `eval()` or untrusted AI JavaScript.
- **Why**: Turns creative AI twists from cosmetic text into real, verifiable gameplay mechanics without compromising safety or frame rate.

---

## 4. Technical Architecture & Data Strategy

### System Architecture & Live Data Flow (Milestone 1 + M2–M6 Extension Hooks)

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   AI GAME BUILDER STUDIO (SPLIT-PANE UI)                   │
│                                                                            │
│  ┌────────────────────────────────┐   ┌─────────────────────────────────┐  │
│  │ LEFT PANE: DIRECTOR CONTROLS   │   │ RIGHT PANE: LIVE PLAYABLE STAGE │  │
│  │                                │   │                                 │  │
│  │ • Guided 4-Step Wizard         │   │ • Stage Top Bar (Title, Audio   │  │
│  │   1. World (Built-in / Custom) │   │   Toggle, Reset, Undo, Save)    │  │
│  │   2. Style & Controls          │   │                                 │  │
│  │   3. Cast & Win Goal           │   │ • Unobtrusive Live HUD Strip    │  │
│  │   4. Twist, Audio & Pacing     │   │   (Score, Lives, Speed, Stage)  │  │
│  │ • Quick Prompt & Tweak Tab     │   │                                 │  │
│  │ • Live Parameter Fine-Tuners   │   │ • 60fps HTML5 Canvas Runtime    │  │
│  │ • Saved Library Drawer         │   │   (Hot-swaps on every edit)     │  │
│  └───────────────┬────────────────┘   │                                 │  │
│                  │                    │ • Contextual Mobile Touch Dock  │  │
│        Instant   │ <16ms              └───────────────▲─────────────────┘  │
│        Draft     ▼                                    │                    │
│  ┌────────────────────────────────┐                   │                    │
│  │ LIVE DRAFT SYNTHESIZER &       │───────────────────┘                    │
│  │ 50ms PLAYABILITY VERIFIER      │────▶ Triggers ────┐                    │
│  │ (Seeded Maze BFS, Reach Check) │                   ▼                    │
│  └───────────────┬────────────────┘   ┌─────────────────────────────────┐  │
│                  │                    │ PROCEDURAL WORLD AUDIO ENGINE   │  │
│                  │ AI Ideas / Polish  │ • 10 World Music Profiles (BPM, │  │
│                  ▼                    │   Scale, Chords, Bass, Arp)     │  │
│  ┌────────────────────────────────┐   │ • Layered Genre SFX (Nitro,     │  │
│  │ SERVER API LAYER               │   │   Jump, Stomp, Step, Collect,   │  │
│  │ • Express (Preview)            │   │   Crash, Victory Fanfare)       │  │
│  │ • CF Workers + D1 (Production) │   │ • Shared Ear-Safe Master Bus    │  │
│  │   - /api/ai-builder/suggest    │   │   + Reverb + Auto SFX Ducking   │  │
│  │   - /api/ai-builder/generate   │   └─────────────────────────────────┘  │
│  │   - /api/games/* [Milestone 2] │                                        │
│  └────────────────────────────────┘                                        │
└────────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Schema Additions

1. **Audio Profile Schema (`GameSpec.audio` — Milestone 1)**:
   - `musicProfile`: `'auto' | 'ocean_chill' | 'city_synthwave' | 'meadow_playful' | 'sky_breeze' | 'space_cosmic' | 'volcano_tribal' | 'jungle_percussion' | 'desert_mirage' | 'retro_chiptune' | 'silent'`
   - `tempoScale`: clamped `0.85`–`1.25` (linked to pacing and live streak/nitro intensity)
   - `sfxIntensity`: `'subtle' | 'arcade' | 'punchy'`
   - `audioTier` *(future Gold Creator Pass hook)*: `'procedural' | 'premium_pack' | 'ai_generated'` (defaults to `'procedural'`), plus optional `customTrackUrl` reserved for paid subscription tiers.
   - Backward-compatible defaults: existing saved `GameSpec` objects without an `audio` field automatically derive their profile from `visuals.environment` and `mechanic`.

2. **Live Draft State Mapping (Milestone 1)**:
   - Left-pane inputs mutate a structured `DirectorDraftState` (`worldId`, `customWorld`, `mechanic`, `hero`, `enemies`, `goal`, `twist`, `pacing`, `lives`, `mazeSize`, `raceDistance`, `musicProfile`, `sfxIntensity`).
   - A pure `synthesizeLiveDraftSpec(draft, currentSpec)` function maps any draft change into a verified `GameSpec` in `<16ms` while preserving any user-customized title or AI-crafted Vector Rigs unless the cast/world changed.
   - `GameSpecRuntime` supports **non-destructive hot updates** for visual/audio/pacing tweaks (so changing music mood or palette doesn't jarringly wipe the screen) and clean reset when switching genres.
   - Audio playback obeys browser autoplay policies: audio unlocks on the first canvas click, keyboard press, or explicit **Audition Soundtrack** button press, syncs with the global mute state, and automatically stops when closing the modal or hiding the tab.

3. **Cloudflare D1 Schema & Portable Game/Asset Contract (Milestone 2)**:
   - **Portable Export / Import (`.gamespec.json` & `.arcade-asset.json`)**: Left-pane action dock includes one-click **Save & Export** for both full games and individual customized elements (World/Background palette & biome, Actor/Sprite Vector Rig, Procedural Audio/Music patch). Exported files carry `schemaVersion`, `exportedAt`, and `templateMeta` so they can be re-imported into any Studio session, committed as system-defined starter templates/assets, or bulk-seeded into D1 as community assets.
   - `arcade_games`: `id`, `slug` (unique short share ID), `title`, `author_name`, `mechanic`, `environment`, `template_kind` (`'user' | 'community' | 'system'`), `spec_json`, `schema_version`, `parent_game_id` (for remixes), `visibility` (`public` | `unlisted`), `play_count`, `remix_count`, `created_at`, `updated_at`.
   - `arcade_assets`: `id`, `slug`, `asset_type` (`'world' | 'actor' | 'audio' | 'rule'`), `name`, `author_name`, `template_kind` (`'user' | 'community' | 'system'`), `payload_json` (validated palette/biome, Vector Rig, synth/SFX patch, or rule block), `parent_asset_id` (for asset remixes), `usage_count`, `created_at`, `updated_at`.
   - `arcade_game_versions`: immutable revision snapshots (`game_id`, `version_num`, `spec_json`, `prompt_summary`, `created_at`) supporting cloud Undo & auditability.
   - Parameterized D1 prepared statements (`db.prepare(...).bind(...)`) with strict payload validation (`validateAndNormalizeGameSpec` + `verifyAndRepairGameSpec`) on every write, plus a CLI seed script that ingests exported `.gamespec.json` and `.arcade-asset.json` files directly into D1.

### Milestone Execution Breakdown (DAG Tasks)

| Milestone | Scope Summary | Depends On | Key Deliverable |
| :--- | :--- | :--- | :--- |
| **M1** *(Done)* | Real-Time Split-Pane Studio UI/UX + Generalized Procedural World/Genre Audio Engine | — | Apply & Preview gated split-pane studio, zero auto-API calls, 10-biome adaptive Web Audio music + layered genre SFX |
| **M2** *(Next)* | Left-Pane Export/Import (Games & Modular Assets), Template Seeding & Cloudflare D1 Persistence | M1 | Left-pane Export/Import (`.gamespec.json` + `.arcade-asset.json`), basic world/sprite/audio customization & remixing, D1 SQL migrations (`arcade_games` + `arcade_assets`) & seed script, CF Workers API + Express dev parity, Antigravity CF deploy runbook |
| **M3** | Declarative Rule/Event Engine, Power-Ups & Multi-Archetype Cast | M1 | Safe `When X → Do Y` trigger evaluator, Shield/Magnet/Slow-Mo/Freeze pickups, secondary enemy & boss behavior (also exportable as `rule` assets) |
| **M4** | Creator Asset Workshop (Visual Rig/Biome/Synth Editor) & Bot Playtester | M2, M3 | Visual editor to reshape/recolor built-in or new Vector-Rig actors, craft custom procedural biomes & synth patches, plus headless physics bot verifier |
| **M5** | Interactive Level Authoring & Multi-Stage Campaigns | M3, M4 | Click-to-edit maze walls & platforms right on canvas, custom multi-stage progression, checkpoints & finale |
| **M6** | Genre Expansion Pack (V3 Runtimes) | M2, M3, M4 | Match-3 / Sliding Block Puzzle, Tower Defense, and Top-Down Mini-RPG engines wired into the same studio, asset registry & audio stack |
