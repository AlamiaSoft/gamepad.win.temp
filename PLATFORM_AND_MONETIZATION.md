# gamepad.win — Platform & Monetization Architecture

`gamepad.win` is an instant-play HTML5 arcade web platform hosting **11 deterministic skill & arcade board games** designed for one-thumb mobile play and keyboard/mouse desktop play. All progression, deterministic daily seeds, URL-based 1v1/2v2 duels, built-in Computer Rivals, Arcade Coins, cosmetics, and ad-adapter hooks run client-side with zero backend dependencies.

---

## 1. Platform Core Systems

### Deterministic Seeds & Game Modes (`src/game/prng.ts`, `src/game/types.ts`)
Every game supports three modes:
- **Daily (`daily`)**: Uses a UTC date hash (`YYYY-MM-DD`) so every player worldwide gets the exact same sequence of levels, shapes, snacks, planets, or courses.
- **Endless (`endless`)**: Generates a fresh random seed per run for high-score chasing. Rewarded revives and tactical boosts are available exclusively in this mode.
- **1v1 Duel (`duel`)**: Replays an exact `seed` from a shared friend link OR automatically launches against a seeded built-in **Computer Rival** (`createBotDuelChallenge`) when started directly from the hub. **Carrom Strike** and **Turbo Ludo** also feature turn-by-turn live board AI in Duel mode.

### Zero-Backend 1v1 Duels & Viral Share (`src/game/duel.ts`, `src/game/share.ts`, `src/components/ShareDuelActions.tsx`)
- Completed runs build a compact `DuelChallenge` (`{ id, game, seed, challenger, targetScore, targetMetric, isBot }`) encoded as Base64URL in `?duel=...`.
- Clicking **vs Bot · 1v1** on any hub card immediately creates a seeded Computer Rival (`Bot · Nova`, `Bot · Rook`, `Bot · Vex`, `Bot · Apex`, `Bot · Mochi`, `Bot · Razor`, `Bot · Volt`, `Bot · Eagle`, `Bot · Ustad`, `Bot · Royal`).
- Opening a friend duel URL launches an incoming duel banner in `HubView.tsx` and sets up a head-to-head run on the identical seed.
- Post-run summaries generate spoiler-free emoji logs (accuracy grids, flight logs, drop logs, scorecards, shot logs, match logs) with 1-tap **WhatsApp**, **Native Share**, and **Copy Link** actions.
- Up to the last 10 duel outcomes are saved locally in `duelHistory` with 1-tap **Rematch** buttons.

### Persistence & Storage (`src/game/storage.ts`)
- Stored under `localStorage` key `gamepad_win_progress_v2` (with seamless migration and cleanup of legacy entries).
- Tracks per-game high scores, daily streaks, `arcadeCoins`, `adFreePass`, `runsSinceInterstitial`, `unlockedCosmetics`, `equippedCosmetics`, `duelHistory`, and audio mute state (`src/game/audio.ts`).

---

## 2. Game Catalog (11 Titles)

| # | Game | Core Mechanic | Modes | Engine | Equipped Cosmetic Type |
|---|------|---------------|-------|--------|------------------------|
| 01 | **Slice & Balance** | Swipe across 18 randomized 2D polygons/compound foods to slice target percentages/grams (`TOTAL_SLICE_DAILY_ROUNDS = 8`). | Daily (8 cuts) / Endless / vs Bot 1v1 | `src/game/sliceEngine.ts` | Blade (`chef`, `katana`, `laser`, `wheel`) |
| 02 | **Snack Drop** | Rigid-body circle physics merge & overflow container with 10 snack tiers (`🫐` → `👑`). | Daily / Endless / vs Bot 1v1 | `src/game/mergeEngine.ts` | Container Jar (`classic`, `frosted`, `neon_jar`, `bento`) |
| 03 | **Orbit Snap** | One-tap tangential orbital slingshot with randomized planet openings across Anchor, Spinner, Drifter, Unstable, and Booster worlds. | Daily / Endless / vs Bot 1v1 | `src/game/engine.ts` | Comet Trail (`streak`, `solar`, `aurora`, `void`) |
| 04 | **Tiny Horde** | Virtual thumbstick / WASD auto-shooter across **45 procedural space sectors**, parallax nebulae, XP gems, and upgrade drafting. | Daily / Endless / vs Bot 1v1 | `src/game/hordeEngine.ts` | Ship Hull (`amber`, `cyan`, `crimson`, `emerald`) |
| 05 | **Ricochet Shot** | Bank-shot tactical shooter with steel bunkers, shatterable glass panes, explosive chain barrels, and armored targets. | Daily (5 stages) / Endless / vs Bot 1v1 | `src/game/ricochetEngine.ts` | Blaster (`cobalt`, `emerald_ray`, `solar_lance`, `violet_rail`) |
| 06 | **Stack & Crush** | Precision timing tower stacker with overhang debris, atmospheric altitude progression, and 5th-floor Crush combos. | Daily / Endless / vs Bot 1v1 | `src/game/stackEngine.ts` | Tower Finish (`prism`, `titanium`, `marble`, `obsidian`) |
| 07 | **Flip & Stick** | One-tap gravity-flip corridor runner across neon/cyber/magma/mint biomes with patrolling vacuums, saws, and pulsed lasers. | Daily (5 stages) / Endless / vs Bot 1v1 | `src/game/flipEngine.ts` | Runner (`volt`, `cyber`, `magma`, `phantom`) |
| 08 | **Pocket Golf** | Slingshot trickshot golf with **36 distinct hole archetypes**, angled rails, bumpers, sand/water/ice hazards, spinners, portals, and Course Maker UGC. | Daily (5 holes) / Endless / vs Bot 1v1 / UGC | `src/game/golfEngine.ts` | Ball (`classic_ball`, `neon_orb`, `gold_orb`, `plasma_orb`) |
| 09 | **Carrom Strike** | Baseline striker slider & flick physics with Queen cover bonuses and turn-by-turn Bot AI in 1v1 Duel. | Daily (3 racks) / Endless / Live Bot 1v1 | `src/game/carromEngine.ts` | Striker (`ivory_star`, `jade_lotus`, `gold_crown`, `neon_prism`) |
| 10 | **Turbo Ludo** | Fast 2-pawn-per-side arcade Ludo race with 28-tile track, Star sanctuaries, captures, bonus rolls, and smart Bot opponent. | Daily / Endless / Live Bot 1v1 | `src/game/ludoEngine.ts` | Pawn Set (`cyan_royal`, `emerald_crest`, `rose_ruby`, `solar_gold`) |
| 11 | **Classic Ludo** | Full 15×15 tabletop Ludo with 4 tokens/seat, 8 safe stars, roll-6 yard exit, 2–4P / 1v1 / 2v2 teams, Computer Bots, and Pass & Play. | Daily 4P / Custom 2P–4P & 2v2 / Live Bot 1v1 | `src/game/classicLudoEngine.ts` | Board Edition (`royal_parchment`, `midnight_velvet`, `emerald_club`, `imperial_gold`) |

---

## 3. Monetization Architecture & Rules

### Competitive Integrity Guardrail
- **Daily Seeds (`daily`) and 1v1 Duels (`duel`) never permit revives or mid-run gameplay boosts.** All competitive scores reflect pure deterministic skill.
- **Cosmetics are 100% visual** and work across all modes.
- **Endless (`endless`) only** enables Second Chance revives (max `1` per run) and mid-run tactical boosts (max `1` per run).

### Pluggable Ad Adapter (`src/game/ads.ts`, `src/components/AdModal.tsx`)
All ad requests route through the `AdProvider` interface:
- `requestRewardedAd(placement, title, rewardLabel)` (`durationSeconds: 5`)
- `requestInterstitialAd()` (`durationSeconds: 4`)

By default, `defaultSimulatedAdProvider` (`UiDrivenAdProvider`) drives `AdModal.tsx` with a countdown preview overlay (cancellable on rewarded clips; unskippable countdown on interstitial breaks). To connect Google H5 Games Ads (`adBreak`), Poki, or CrazyGames in production, implement `AdProvider` and register it via `setAdProvider(customProvider)`.

### Economy Loops (`src/game/cosmetics.ts`, `src/game/storage.ts`)
- **Starter Balance**: New players begin with `120` Arcade Coins.
- **Per-Run Payouts (`computeCoinsForRun`)**:
  - Score payout: `8` to `80` coins (`clamp(8, 80, round(score / 45))`)
  - Daily run bonus: `+25` coins
  - Full Daily clear bonus (`failureReason === 'complete'`): `+25` coins
  - 1v1 Duel victory bonus: `+25` coins
- **Rewarded Shop Drop**: Watching a 5s rewarded clip in `ShopModal.tsx` awards `+75` Arcade Coins (`REWARDED_SHOP_COINS = 75`).
- **Ad-Free Pass**: Unlocked permanently for `500` Arcade Coins (`AD_FREE_PASS_PRICE = 500`), setting `adFreePass: true` and disabling all between-run interstitials.

### Endless Second Chance Revives (`src/components/ReviveModal.tsx`)
When an Endless run ends with `canRevive === true`, `App.tsx` pauses before finalizing `recordRunResult` and offers **Watch 5s Clip (Free Revive)** or **Spend 60 Coins** (`ENDLESS_REVIVE_COIN_COST = 60`):
- **Slice & Balance**: Restores `+1` Strike (`lives`) while preserving current round and streak.
- **Snack Drop**: Clears the upper ~30% of stacked snacks / rim hazards with particle shockwaves and resets the overflow timer.
- **Orbit Snap**: Places the comet safely back into orbit on the last reached planet (stabilizing it if unstable).
- **Tiny Horde**: Restores `3 HP`, grants `2.4s` invulnerability, and triggers an EMP knockback blast.
- **Ricochet Shot**: Restores `+1` Heart and grants `+2` extra bank shots on the current stage.
- **Stack & Crush**: Restores ledge width (`+28px`, min `88px`) and slows the next 2 slabs.
- **Flip & Stick**: Respawns safely on the rail with a `2.4s` Phase Shield and clears nearby hazards.
- **Pocket Golf**: Restores `+1` Heart and grants `+2` extra strokes on the active hole.
- **Carrom Strike**: Restores `+1` Heart and grants `+4` Striker shots on the current rack.
- **Turbo Ludo**: Rewinds the Bot's lead pawn by 6 tiles and grants an instant **Loaded 6** roll.

### Endless Tactical Boosts (`App.tsx`)
While playing Endless mode, a slim bottom action bar offers a once-per-run tactical boost via a **5s Clip** or **35 Arcade Coins** (`ENDLESS_BOOST_COIN_COST = 35`):
- **Slice & Balance**: `+2 Laser Guides`
- **Snack Drop**: `Swap + Settle`
- **Orbit Snap**: `3x Magnet`
- **Tiny Horde**: `Bonus Draft`
- **Ricochet Shot**: `3-Bounce Sight (3)` (extends aim preview across 3 bounces)
- **Stack & Crush**: `Slow-Mo (4)`
- **Flip & Stick**: `Phase Shield`
- **Pocket Golf**: `Pro Aim (3)`
- **Carrom Strike**: `Pro Striker Sight (3)` (extended aim line + subtle pocket magnetism)
- **Turbo Ludo**: `Loaded 6 Die` (guarantees a `6` on your next roll)

### Interstitial Cadence (`App.tsx`)
- `runsSinceInterstitial` increments on each completed run when `!adFreePass`.
- When clicking **Play Again**, **Switch Mode**, or returning to **All Games** after a finished run, `maybeShowInterstitial()` displays a 4s break only if `!progress.adFreePass && progress.runsSinceInterstitial >= 4`, then resets `runsSinceInterstitial` to `0`.
- Interstitials never interrupt active gameplay.

### Cosmetic Shop (`src/components/ShopModal.tsx`, `src/game/cosmetics.ts`)
- Contains **44 items** (4 per game across all 11 games: 1 unlocked starter + 3 unlockable items priced between `120` and `320` coins).
- Slice & Balance blades (`chef`, `katana`, `laser`, `wheel`) can be unlocked either via in-game skill milestones in `recordRunResult` or directly in the Shop.

---

## 4. Year-Round Level Generation & UGC (`src/game/levelGenerator.ts`, `scripts/generate-year-levels.ts`, `src/game/golfUgc.ts`)

- **Deterministic 365+ Day Levels**: `levelGenerator.ts` uses `mulberry32` + `hashString` (`YYYY-MM-DD` + `game` + `stageIndex`) to generate 5-stage Daily tours and infinite Endless stages for **Flip & Stick**, **Pocket Golf** (36 distinct hole archetypes), **Ricochet Shot**, **Tiny Horde** (45 distinct sector archetypes), and cross-game stage specs across all 11 games.
- **CLI Generator Script**: `npx tsx scripts/generate-year-levels.ts` exercises `generateYearLevelPack(365)` to generate and verify 365 days × 5 stages across all 11 games (`--days`, `--stages`, `--year`, `--out` flags supported).
- **Pocket Golf Course Maker (UGC)**: Players can build custom Pocket Golf courses in `GolfMakerModal.tsx`, verify solvability via mandatory `Test & Verify`, save locally (`My Courses`), and share zero-server `?golf_ugc=...` links.
- **Developer Agent Guide**: See [`LEVEL_GENERATION_GUIDE.md`](./LEVEL_GENERATION_GUIDE.md) for complete schemas, seeding rules, solvability invariants, and extension playbooks.
