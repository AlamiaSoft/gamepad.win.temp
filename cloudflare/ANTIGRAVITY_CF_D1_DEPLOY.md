# Antigravity IDE — Cloudflare Workers + D1 Deployment Runbook

Use this runbook to integrate the **Creator Studio** (Milestone 1 + Milestone 2) onto a review branch of `AlamiaSoft/crickame.com` and deploy persistent games & modular assets to **Cloudflare D1**.

---

## 1. Branch & Code Placement
1. Create a feature branch in your production repo:
   ```bash
   git checkout -b feat/creator-studio-v2-d1
   ```
2. Copy the frontend module into your web app:
   - `src/arcade-suite/` → `apps/web/src/arcade-suite/`
3. Copy the Cloudflare persistence pack:
   - `cloudflare/migrations/0001_arcade_games_and_assets.sql` → your Workers/Pages `migrations/` folder
   - `cloudflare/workerArcadeApi.ts` → your Workers API router directory
   - `cloudflare/seed-d1-templates.mjs` → `scripts/seed-d1-templates.mjs`

---

## 2. Configure Cloudflare D1 Binding (`wrangler.toml` / `wrangler.jsonc`)
Ensure your Worker / Pages project binds your D1 database as `DB`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "gamepad_arcade_db"
database_id = "<YOUR_CLOUDFLARE_D1_DATABASE_ID>"
migrations_dir = "migrations"
```

Set an admin secret in Cloudflare (used only when publishing/deleting `system` templates):
```bash
npx wrangler secret put ADMIN_API_TOKEN
```

---

## 3. Apply D1 Migrations (Local Preview & Remote Staging/Prod)
```bash
# 1. Local Wrangler D1 test
npx wrangler d1 migrations apply gamepad_arcade_db --local

# 2. Remote Cloudflare D1
npx wrangler d1 migrations apply gamepad_arcade_db --remote
```

---

## 4. Mount the Workers API Router
Inside your Cloudflare Worker `fetch` handler (or Pages Functions `functions/api/[[path]].ts`), delegate `/api/games*` and `/api/assets*` directly to `handleWorkerArcadeApi`:

```ts
import { handleWorkerArcadeApi, type WorkerArcadeEnv } from './workerArcadeApi';

export default {
  async fetch(request: Request, env: WorkerArcadeEnv): Promise<Response> {
    const arcadeRes = await handleWorkerArcadeApi(request, env);
    if (arcadeRes) return arcadeRes;

    // ...existing API / static asset routes
    return new Response('Not Found', { status: 404 });
  },
};
```

> **Zero Frontend Changes Needed**: Creator Studio's client (`arcadeLibraryClient.ts`) calls the exact same `/api/games/*` and `/api/assets/*` endpoints in both local Express preview and Cloudflare Workers production.

---

## 5. Seed System & Community Templates from Creator Studio Exports
1. Design & playtest games or modular worlds/actors/audio patches inside **Creator Studio**.
2. Click **Export JSON** (`.gamespec.json`) or **Export World / Actor / Audio** (`.arcade-asset.json`) to save them locally into a folder (e.g., `./exports/`).
3. Generate an idempotent D1 seed file and push to Cloudflare D1:
   ```bash
   node scripts/seed-d1-templates.mjs --dir=./exports --kind=system --out=migrations/seed_templates.sql
   npx wrangler d1 execute gamepad_arcade_db --file=migrations/seed_templates.sql --remote
   ```

---

## 6. Branch Verification Checklist Before Merging to Production
- [ ] `GET /api/games?kind=system` returns seeded templates with HTTP 200.
- [ ] `POST /api/games` saves a user game and returns `{ game: { slug, ... }, verifiedChecks }`.
- [ ] Opening `/?game=<slug>` loads and launches the shared game directly.
- [ ] `POST /api/games/<slug>/remix` creates a forked copy and increments `remix_count`.
- [ ] `POST /api/assets` and `GET /api/assets?type=world` persist and return modular world/actor/audio assets.
- [ ] Attempting `POST /api/games` with `templateKind: "system"` without `ADMIN_API_TOKEN` returns HTTP `403`.
