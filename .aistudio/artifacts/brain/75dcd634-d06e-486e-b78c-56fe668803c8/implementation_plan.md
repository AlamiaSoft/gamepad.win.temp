# GAMEPAD.win Luminous 3D Design System, Skills Overhaul & Interactive GridLock Prototype

Overhauls the GAMEPAD.win design system, game-authoring skills, and reusable Luminous primitives so every newly built or upgraded game genuinely matches the sculpted 2.5D depth, volumetric energy, and kinetic polish of the official 3D studio icons—validated live through a fully playable, richly animated **GridLock** reference showcase.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The plan incorporates all three scope and design decisions confirmed in Phase 1. Review the confirmed direction and recommended defaults below before approving execution.

- **Confirmed Scope**: Overhaul the game-design **skills**, upgrade the shared **Luminous 3D primitives** (DOM/CSS, SVG, Canvas 2D, and Motion/FX), and build a **live interactive showcase** accessible directly inside the app.
- **Confirmed Visual Elevation**: **Sculpted 2.5D bevels, volumetric glow, and kinetic flares**—translating the extruded depth, inner glass frames, glowing energy conduits, and 4-point star bursts seen in the 3D icons directly onto crisp, touch-friendly playable boards.
- **Confirmed Pilot Prototype**: **GridLock only** for this phase, built as the gold-standard interactive reference proving cell-to-cell energy tracing, checkpoint ignition, blocked-move feedback, and win/loss celebrations before rolling the same patterns out to Daily Flip and other titles.
- **Recommended Default — Unified Material & Motion Vocabulary**: Standardize every skill document, TypeScript contract, CSS material selector, and Canvas helper onto one conflict-free naming scheme and remove contradictory legacy skill drafts so future AI/human game builds never receive mixed instructions.
- **Recommended Default — Non-Destructive Access Point**: Mount the live **Luminous Lab & GridLock Showcase** via a dedicated switcher in the existing arcade hub header so all 11 existing games remain completely intact and playable while the new design system is audited side by side.

---

## 1. Overview & Core Concept

### What It Does
Currently, GAMEPAD.win's official 3D studio icons promise tactile extruded glass blocks, hovering luminous beams, molten-gold focal pieces, and sweeping cyan→violet→gold energy arcs—while the underlying Luminous primitives render static 2D gradient squares with zero animation choreography, and the game-designer skill folder contains conflicting legacy rules and mismatched API signatures.

This overhaul closes all four systemic gaps at once:
1. **Unifies & Hardens the Design Skills**: Consolidates the fragmented skill docs into one conflict-free specification with a dedicated **Motion & Feedback Choreography** reference module, harmonized API contracts, resolved Kids Zone dual-theme guidance, and an expanded **14-Gate QA & Animation Parity Rubric**.
2. **Upgrades the Luminous Primitives to True 2.5D + Motion**: Evolves the shared DOM/CSS, SVG, and Canvas 2D libraries from flat resting styles into sculpted 2.5D beveled tiles with extruded pedestal lips, layered inner glass hairlines, volumetric lock-in beams, 3-pass polyline energy conduits, 4-point kinetic star flares, and reusable compositor-only motion recipes (including cell travel, checkpoint ignition, 3D card-flip readiness, error recoil, and victory/loss celebrations).
3. **Ships an Interactive GridLock Reference Arena**: Builds a fully playable, deterministic **GridLock** showcase directly beside its official 3D studio icon, demonstrating every icon-to-stage cue in real time across Cosmic Sapphire Dark and Daylight Paper Light modes.
4. **Upgrades the Icon-vs-Stage Audit**: Evolves the audit harness from frozen 4-tile cards into an interactive parity inspector with live animation triggers and motion-gate verification.

### Target Audience / Persona
- **Game Designers & AI Game-Authoring Agents**: Need unambiguous, copy-paste-safe design contracts and reusable primitives so newly generated games automatically look and feel like flagship GAMEPAD.win titles.
- **Players**: Experience responsive, tactile, joyful puzzle gameplay where every tap, drag, checkpoint lock, invalid move, and victory carries unmistakable visual, motion, and audio feedback.

### Key Value
Establishes a single, verified visual-and-motion truth: what a player sees in a game's 3D icon is unmistakably what comes alive on the playable board.

---

## 2. User Experience & Visual Design

### Key User Flows
1. **Enter the Luminous Lab & GridLock Showcase**: From the top bar of the Arcade Hub, the user opens the **Luminous Lab** view (and can switch back to the Arcade Hub at any time without losing state).
2. **Side-by-Side Icon-to-Stage Comparison**: The top lockup pairs the official 3D **GridLock** SVG icon directly alongside the live GridLock title, quiet unboxed monospace telemetry (`Stage · Path Progress · Moves · Time`), a segmented difficulty/board selector (`4×4 Warmup` · `5×5 Daily` · `6×6 Master`), and instant **Cosmic Dark / Daylight Paper** and **Reduced Motion** toggles.
3. **Live Animated Gameplay**:
   - **Tracing & Movement**: Dragging across adjacent cells, tapping, or steering with `Arrow` / `WASD` keys glides a glowing 3-pass **cyan-to-cobalt energy conduit** from cell center to cell center. The active head cell floats slightly with a top-down **volumetric cyan lock-in beam** echoing the hovering cube in the GridLock icon.
   - **Checkpoint Ignition**: Stepping onto a numbered **molten-gold 2.5D checkpoint** in exact sequence triggers a kinetic pop, a 4-point golden star flare burst, and a crystalline pulse that locks the checkpoint's aura.
   - **Backtracking & Undo**: Stepping back onto the previous path cell smoothly retracts the beam segment and de-energizes the vacated tile into its recessed sapphire well.
   - **Blocked / Out-of-Order Feedback**: Trying to cross a smoked-obsidian barrier wall or hit a checkpoint out of order fires a crisp horizontal recoil (`<= 220ms`), rose-crimson rim flash, gentle error chime, and a brief 1-line non-hue status cue (e.g., `"Visit checkpoint 2 first"` or `"Wall blocked"`).
   - **Smart Hint Beam**: Clicking **Hint** pulses an animated golden-cyan directional guide beam along the next valid step from the current solved-path solver.
   - **Win Celebration**: Filling every playable cell and reaching the final checkpoint ignites a staggered diagonal **emerald-to-gold crystal resonance wave** across the entire board, launches a sweeping **cyan→violet→gold kinetic energy ribbon** and Canvas-rendered 4-point star-flare burst (`< 60` particles, `1.5s`), and reveals a Luminous Result Overlay with animated 3D SVG rating stars, tabular stats, and instant **Next Stage / Replay** actions.
   - **Stall / Reset / Lose Cue**: Triggering a dead-end stall or running the **Test Loss Cue** action demonstrates the calm, readable loss/retry state (soft board dim, rose-amber pulse on the trapped head cell, and clear `"Dead end — Undo or Reset"` prompt) without punishing flashiness.
4. **Interactive Feedback & Parity Audit Panel**: Alongside the live board on desktop (and cleanly stacked below on mobile), a structured **Icon-vs-Stage Parity Inspector** lets the reviewer trigger individual choreography cues (**Replay Win Wave**, **Test Blocked Recoil**, **Test Dead-End Cue**, **Pulse Hint**) and verify all 4 material states and icon-to-stage parity assertions live.

### Visual Identity & Theme
- **Aesthetic Direction**: **Luminous 3D Studio Glass & Kinetic Neon**—sculpted 2.5D crystalline geometry with directional top-left studio lighting, translucent glass bevels, zero thick black cartoon outlines, and restrained, purposeful energy trails.
- **Color Palette & Mood (60-30-10 Budget)**:
  - *Cosmic Sapphire Dark (Default)*: 60% deep atmospheric navy canvas (`--gp-bg: #070B1E` with subtle radial cyan/gold/violet corner washes), 30% recessed chamfered sapphire board wells & frosted glass surfaces (`--gp-surface: #101733`, `--gp-surface-2: #18224A`, `--gp-border: #28376B`), 10% high-energy interactive accents (`--gp-accent: #08BCEB` cyan conduit, `--gp-gold: #FFC21C` checkpoints & stars, `--gp-accent-success: #22E58B` locked resonance, `#FB7185` rose error rim).
  - *Daylight Paper Light Mode*: 60% warm editorial paper (`--gp-bg: #F4F2EC`), 30% crisp frosted white & cool sapphire-slate recessed wells (`--gp-surface: #FFFFFF`, `--gp-surface-2: #ECE9E0`, `--gp-border: #D5CFC0`, `--gp-text: #14161F`), 10% calibrated cobalt/cyan (`#2563EB` / `#08BCEB`), molten gold (`#F5B51C`), and emerald (`#16A34A`) maintaining WCAG AA `>= 4.5:1` text contrast.
- **Typography & Hierarchy (2+1 System)**:
  - *Display*: `Bricolage Grotesque` (700–800) with `text-wrap: balance` for game titles, checkpoint numerals, and victory headlines.
  - *Body & Controls*: `Plus Jakarta Sans` (400–600) for clear, single-line controls (`whitespace-nowrap`) and concise cues.
  - *Telemetry & Counters*: `DM Mono` with `font-variant-numeric: tabular-nums` for move counts, timers, stage metadata (`·` separated, zero pill boxes), and progress fractions.
- **Sculpted 2.5D Tile & Board Craft**:
  - **2px Chamfered Sapphire Bezel**: Outer gradient rim (`#22F2FF → #4F8DFF → #A855F7 → #FFC83D`) framing a deep recessed matrix cavity with subtle coordinate grid hairlines matching the GridLock icon deck.
  - **Extruded 2.5D Piece Depth**: Active/checkpoint tiles render an extruded lower 3D pedestal lip (`4px–5px` shaded bottom bevel), a `1px` top-left specular catch-light rim, and an inset translucent inner glass frame (`4px` inset hairline) so every piece reads as a physical sculpted prism rather than a flat colored rectangle.
  - **Volumetric Path Conduits**: A dedicated pointer-events-none SVG layer directly above the recessed wells draws a 3-pass energy ribbon (wide soft bloom + saturated cyan-cobalt core + crisp white inner filament) seamlessly linking consecutive cells, topped by a subtle vertical cyan lock-in beam on the active head cell.

### Interactive Feedback & Motion
All animations use compositor-only properties (`transform`, `opacity`, `filter`), keep routine interactions `<= 200ms`, cap particle bursts at `< 60` particles on a lightweight Canvas overlay, and honor `@media (prefers-reduced-motion: reduce)` plus an in-lab toggle:
- **Cell Step / Lock-In (`160ms`)**: Crisp spring pop (`scale 0.92 → 1.04 → 1.0`) + radial catch-light flare + soft ascending harmonic step chime.
- **Beam Travel (`180ms`)**: Animated SVG conduit draw-in between adjacent cell centers with directional shimmer.
- **Checkpoint Ignition (`260ms`)**: Molten-gold burst ring + 4-point star flare emission + bright chime interval.
- **Invalid Move / Barrier Recoil (`220ms`)**: 2-cycle horizontal shake (`±5px`), rose-crimson rim flash, tactile error tone, and non-hue inline explanation.
- **Win Resonance Cascade (`650ms` staggered + `1.5s` flare burst)**: Diagonal wave sweeps every cell from cyan into shimmering emerald-gold crystal, followed by the branded cyan→violet→gold kinetic arc and 3-star luminous result card.
- **Dead-End / Loss Cue (`300ms`)**: Calm amber-rose ring pulse around the blocked head cell with gentle dimming of unreachable wells and a clear Undo / Reset prompt.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Consolidating Skills Into One Canonical Family**:
  - *Chosen Approach*: Remove/archive contradictory legacy skill fragments (`mnt_user-data_outputs_*` duplicates), add a dedicated **Motion & Feedback Choreography** reference module linked directly from the main `gamepad-game-designer` skill hub, harmonize all material/Canvas API names with the real TypeScript code, resolve the Kids Zone palette contradiction (warm daylight cloud canvas vs. twilight), and expand the QA checklist from 12 to 14 gates to enforce animation & win/lose feedback parity.
  - *Why*: AI agents and engineers currently get conflicting rules (flat vs. 2.5D, polyline vs. paddle beam, dark vs. light Kids Zone) and zero concrete motion recipes. One clean, linked source of truth eliminates drift.
  - *Alternatives Considered*: Appending new rules on top of the legacy files; rejected because conflicting instructions cause agents to fall back to generic dark flat tiles.

- **Decision 2 — Sculpted 2.5D Ortho-Grid Over Skewed Isometric Hitboxes for Live GridLock**:
  - *Chosen Approach*: Keep GridLock's interactive matrix aligned to a crisp orthogonal grid (guaranteeing `>= 44×44px` touch accuracy, effortless drag-tracing on mobile, and clean keyboard arrow mapping) while bringing the icon's 3D craft via extruded 2.5D bevel walls, inner glass hairlines, volumetric lock-in beams, 3-pass glowing path conduits, and kinetic star-flare bursts.
  - *Why*: True rotated isometric DOM hitboxes degrade diagonal swipe ergonomics on phones and distort numbered checkpoints; sculpted 2.5D preserves 100% of the icon's material & kinetic magic with zero usability penalty.
  - *Alternatives Considered*: Full CSS 3D `rotateX/rotateZ` isometric projection; rejected due to cramped touch targets and skewed numeral legibility on 360px viewports.

- **Decision 3 — Shared Reusable Choreography Primitives (`dom` + `canvas` + `motion`)**:
  - *Chosen Approach*: Build GridLock's beam conduits, 2.5D tile materials, star-flare particle burst layer, recoil/ignition animations, and future-ready 3D card-flip keyframes inside the shared `luminous-primitives` module rather than hardcoding them inside GridLock.
  - *Why*: When Daily Flip, Merge Rush, Circuit Run, or the 11 Arcade Suite games are upgraded next, they simply import the exact same verified primitives and motion choreography with zero re-engineering.
  - *Alternatives Considered*: Custom CSS/JS inside the GridLock component only; rejected because it wouldn't improve future game generation quality.

- **Decision 4 — Deterministic Built-In GridLock Solver & Curated Stages**:
  - *Chosen Approach*: Include a pure TypeScript GridLock rules & validation module with verified Hamiltonian-path puzzles across 3 board tiers (`4×4`, `5×5`, `6×6`) plus a live solver-backed Hint system and dead-end detection.
  - *Why*: Guarantees every stage in the showcase is 100% solvable, supports real backtracking/checkpoint order rules, and allows instant demonstration of every gameplay cue (move, checkpoint, undo, hint, invalid block, dead-end stall, and win celebration).

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                  GAMEPAD Design Skills & Art Contracts                   │
│  Canonical Designer Hub · Materials & Primitives · Motion Choreography   │
│  Art Direction Contracts (with Motion Spec) · 14-Gate Parity QA Rubric   │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ governs & stays 1:1 synced with
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                 Shared Luminous 3D Primitives Library                    │
│  ┌───────────────────┐  ┌────────────────────┐  ┌─────────────────────┐  │
│  │ Contracts & State │  │ 2.5D DOM/SVG + CSS │  │ Canvas 2D & FX      │  │
│  │ • 7 Material Roles│  │ • 2.5D Extruded    │  │ • drawLuminousBlock │  │
│  │ • 6 Frame Types   │  │   Tile & Lip CSS   │  │ • drawLuminousOrb   │  │
│  │ • Motion Contract │  │ • 3-Pass SVG Path  │  │ • drawLuminousBeam  │  │
│  │ • 14 Parity Gates │  │   Conduit Helper   │  │ • drawEnergyPath    │  │
│  │                   │  │ • 3D Flip & Recoil │  │ • StarFlareOverlay  │  │
│  │                   │  │   Motion Keyframes │  │   (Victory/Burst)   │  │
│  └───────────────────┘  └────────────────────┘  └─────────────────────┘  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ consumed by
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               Live Interactive Luminous Lab & Showcase                   │
│  ┌──────────────────────────────┐  ┌──────────────────────────────────┐  │
│  │ Interactive GridLock Arena   │  │ Icon-vs-Stage Audit & FX Panel   │  │
│  │ • Pure GridLock State Engine │  │ • Official 3D SVG Icon Lockup    │  │
│  │   (4×4, 5×5, 6×6 + Hints)    │  │ • Live Dark / Daylight Toggle    │  │
│  │ • Pointer Drag + Tap + Keys  │  │ • Reduced Motion Preview Toggle  │  │
│  │ • SVG Glowing Beam Layer     │  │ • One-Click Cue Triggers         │  │
│  │ • Volumetric Active Head     │  │   (Win Wave / Recoil / Dead-End) │  │
│  │ • Canvas Star-Flare Overlay  │  │ • Live 14-Gate Parity Checklist  │  │
│  │ • Web Audio Step/Win Chimes  │  │ • Material & Motion Swatch Deck  │  │
│  └──────────────────────────────┘  └──────────────────────────────────┘  │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │ mounted cleanly inside
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                Existing Arcade Suite Shell (Preserved)                   │
│  Hub Header Toggle ("Luminous Lab" ⇄ "Arcade Hub") · All 11 Games Intact │
└──────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State
- **Game Art Direction & Choreography Contract**: Extends each game's typed contract with an explicit `choreography` section defining required visual animations for `onMove`, `onCheckpointOrMatch`, `onInvalid`, `onWin`, and `onLose`, plus aligned `LuminousMaterialRole` values shared identically between TypeScript, CSS, and skill docs.
- **GridLock Pure State Model**: Holds active board dimensions (`rows`, `cols`), `walls` (blocked cells), ordered `checkpoints` (`1..N`), reference `solutionPath` (for guaranteed solvability and smart hints), `visitedPath` (ordered player coordinates), `moves`, `elapsedMs`, `status` (`playing | won | stalled`), `lastEvent` (drives transient step/ignition/recoil/undo visual cues without leaking timers), and `hintCell`.
- **Lab UI Preferences**: Active view (`hub | luminous-lab`), theme mode (`dark | light`), `reducedMotion` override, selected GridLock difficulty (`4x4 | 5x5 | 6x6`), and mute state—persisted lightly in local UI state / `localStorage` with zero backend dependencies.

### Interactive Component & State Mapping
- **Hub Header Switcher**: Clicking **Luminous Lab** toggles cleanly into the GridLock & Design System showcase; clicking **Back to Arcade** returns immediately to the 11-game hub while cleaning up active timers and audio cues.
- **Board Pointer & Keyboard Controller**:
  - `pointerdown` on checkpoint `1` or the current path head initiates continuous drag-tracing; `pointerenter` / coordinate hit-testing on adjacent cells extends or backtracks `visitedPath` cleanly at 60fps.
  - Clicking an adjacent cell steps once; clicking an earlier path cell backtracks to that cell; clicking an invalid cell or crossing a wall sets `lastEvent = { type: 'invalid', cell, reason }` to trigger the recoil animation and non-hue status cue.
  - Keyboard `Arrow*` / `WASD` moves the head cell, `U` / `Z` / `Backspace` undoes the last step, `H` pulses the solver-backed Hint beam, and `R` resets the board cleanly.
- **FX & Celebration Orchestrator**: Subscribes to `lastEvent` and `status` transitions—firing targeted 4-point star-flare bursts at exact tile coordinates on checkpoint ignition, sweeping the staggered diagonal resonance class + branded kinetic arc + confetti/star burst on `status === 'won'`, and highlighting trapped dead ends on `status === 'stalled'`.
- **Audit Inspector Controls**: Every preview button (**Replay Win Celebration**, **Trigger Invalid Recoil**, **Simulate Dead-End**, **Pulse Hint**, **Dark / Daylight Paper**, **Reduced Motion**) directly drives the live GridLock board and visual audit cards with working handlers and immediate visual feedback.
