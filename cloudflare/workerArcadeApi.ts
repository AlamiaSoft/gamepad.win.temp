/**
 * Drop-In Cloudflare Workers / Pages Functions API Router for Cloudflare D1
 *
 * Implements the exact REST contract used by Creator Studio's frontend:
 *   GET    /api/games               (?kind=all|system|community|user&mechanic=...&q=...)
 *   POST   /api/games               (create or update a validated, playability-verified game)
 *   GET    /api/games/:slug         (fetch game by short share slug)
 *   POST   /api/games/:slug/remix   (fork a game with parent_game_id lineage + remix_count++)
 *   POST   /api/games/:slug/play    (increment play_count)
 *   DELETE /api/games/:slug         (delete non-system game; system requires admin token)
 *
 *   GET    /api/assets              (?type=all|world|actor|audio&kind=all|system|community|user)
 *   POST   /api/assets              (save/publish modular world, actor, or audio asset)
 *   POST   /api/assets/:slug/remix  (fork an asset with parent_asset_id lineage + usage_count++)
 *   DELETE /api/assets/:slug        (delete non-system asset; system requires admin token)
 *
 * All D1 queries use strictly parameterized prepared statements (.prepare(...).bind(...)).
 */
import {
  type ArcadeAssetRecord,
  type ArcadeGameRecord,
  isValidSlug,
  slugifyName,
  type TemplateKind,
  validateAndNormalizeArcadeAsset,
} from '../src/arcade-suite/game/arcadeAssets';
import {
  generateGameSpecId,
  validateAndNormalizeGameSpec,
} from '../src/arcade-suite/game/gameSpec';
import { verifyAndRepairGameSpec } from '../src/arcade-suite/game/gameSpecVerifier';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface WorkerArcadeEnv {
  DB: D1DatabaseLike;
  ADMIN_API_TOKEN?: string;
}

interface GameRow {
  id: string;
  slug: string;
  title: string;
  author_name: string;
  mechanic: string;
  environment: string;
  template_kind: TemplateKind;
  visibility: 'public' | 'unlisted';
  spec_json: string;
  parent_game_id: string | null;
  play_count: number;
  remix_count: number;
  created_at: number;
  updated_at: number;
}

interface AssetRow {
  id: string;
  slug: string;
  asset_type: 'world' | 'actor' | 'audio' | 'rule';
  name: string;
  description: string;
  author_name: string;
  template_kind: TemplateKind;
  payload_json: string;
  parent_asset_id: string | null;
  usage_count: number;
  created_at: number;
  updated_at: number;
}

const MAX_BODY_BYTES = 65536;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function isAuthorizedAdmin(request: Request, env: WorkerArcadeEnv): boolean {
  const expected = env.ADMIN_API_TOKEN?.trim();
  if (!expected) return false;
  const auth = request.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  return token.length > 0 && token === expected;
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new Error('Payload exceeds 64 KB limit.');
  }
  const parsed = text ? JSON.parse(text) : {};
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Expected JSON object body.');
  }
  return parsed as Record<string, unknown>;
}

function mapGameRow(row: GameRow): ArcadeGameRecord {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    author: row.author_name,
    mechanic: row.mechanic as ArcadeGameRecord['mechanic'],
    environment: row.environment as ArcadeGameRecord['environment'],
    templateKind: row.template_kind,
    parentGameId: row.parent_game_id,
    visibility: row.visibility,
    playCount: Number(row.play_count) || 0,
    remixCount: Number(row.remix_count) || 0,
    createdAt: Number(row.created_at) || Date.now(),
    updatedAt: Number(row.updated_at) || Date.now(),
    spec: validateAndNormalizeGameSpec(JSON.parse(row.spec_json)),
  };
}

function mapAssetRow(row: AssetRow): ArcadeAssetRecord {
  return validateAndNormalizeArcadeAsset({
    id: row.id,
    slug: row.slug,
    assetType: row.asset_type,
    name: row.name,
    description: row.description,
    author: row.author_name,
    templateKind: row.template_kind,
    parentAssetId: row.parent_asset_id,
    usageCount: Number(row.usage_count) || 0,
    createdAt: Number(row.created_at) || Date.now(),
    updatedAt: Number(row.updated_at) || Date.now(),
    payload: JSON.parse(row.payload_json),
  });
}

export async function handleWorkerArcadeApi(
  request: Request,
  env: WorkerArcadeEnv
): Promise<Response | null> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (!path.startsWith('/api/games') && !path.startsWith('/api/assets')) {
    return null;
  }

  try {
    // ==================== /api/games ====================
    if (path === '/api/games' && method === 'GET') {
      const kind = url.searchParams.get('kind') ?? 'all';
      const mechanic = url.searchParams.get('mechanic') ?? '';
      const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();

      const where: string[] = ["visibility = 'public'"];
      const binds: unknown[] = [];

      if (kind === 'system' || kind === 'community' || kind === 'user') {
        where.push('template_kind = ?');
        binds.push(kind);
      }
      if (mechanic && /^[a-z_]{3,24}$/.test(mechanic)) {
        where.push('mechanic = ?');
        binds.push(mechanic);
      }
      if (q) {
        where.push('(LOWER(title) LIKE ? OR LOWER(author_name) LIKE ?)');
        binds.push(`%${q}%`, `%${q}%`);
      }

      const sql = `SELECT * FROM arcade_games WHERE ${where.join(' AND ')} ORDER BY CASE template_kind WHEN 'system' THEN 0 WHEN 'community' THEN 1 ELSE 2 END, updated_at DESC LIMIT 80`;
      const { results } = await env.DB.prepare(sql).bind(...binds).all<GameRow>();
      return jsonResponse({ games: results.map(mapGameRow) });
    }

    if (path === '/api/games' && method === 'POST') {
      const body = await readJsonBody(request);
      const author =
        typeof body.author === 'string' && body.author.trim()
          ? body.author.trim().slice(0, 28)
          : 'Player';
      const requestedKind = body.templateKind;
      let templateKind: TemplateKind =
        requestedKind === 'community' ? 'community' : 'user';
      if (requestedKind === 'system') {
        if (!isAuthorizedAdmin(request, env)) {
          return jsonResponse({ error: 'Admin authorization required for system templates.' }, 403);
        }
        templateKind = 'system';
      }

      const rawSpec = body.spec ?? body;
      const normalized = validateAndNormalizeGameSpec(rawSpec, author);
      const verified = verifyAndRepairGameSpec(normalized);
      const now = Date.now();
      const rawSlug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : '';
      const slug = isValidSlug(rawSlug) ? rawSlug : slugifyName(verified.spec.title, 'game');
      const visibility = body.visibility === 'unlisted' ? 'unlisted' : 'public';
      const id = verified.spec.id || generateGameSpecId();
      const specJson = JSON.stringify({ ...verified.spec, id });

      const existing = await env.DB.prepare('SELECT id, template_kind FROM arcade_games WHERE slug = ?')
        .bind(slug)
        .first<{ id: string; template_kind: TemplateKind }>();

      if (existing && existing.template_kind === 'system' && !isAuthorizedAdmin(request, env)) {
        return jsonResponse({ error: 'System templates cannot be overwritten without admin access.' }, 403);
      }

      const targetId = existing ? existing.id : id;
      if (existing) {
        await env.DB.prepare(
          `UPDATE arcade_games
           SET title = ?, author_name = ?, mechanic = ?, environment = ?, template_kind = ?, visibility = ?, spec_json = ?, updated_at = ?
           WHERE id = ?`
        )
          .bind(
            verified.spec.title,
            author,
            verified.spec.mechanic,
            verified.spec.visuals.environment,
            templateKind,
            visibility,
            specJson,
            now,
            targetId
          )
          .run();
      } else {
        await env.DB.prepare(
          `INSERT INTO arcade_games
           (id, slug, title, author_name, mechanic, environment, template_kind, visibility, schema_version, spec_json, parent_game_id, play_count, remix_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 2, ?, NULL, 0, 0, ?, ?)`
        )
          .bind(
            targetId,
            slug,
            verified.spec.title,
            author,
            verified.spec.mechanic,
            verified.spec.visuals.environment,
            templateKind,
            visibility,
            specJson,
            now,
            now
          )
          .run();
      }

      const verRow = await env.DB.prepare(
        'SELECT COALESCE(MAX(version_num), 0) AS max_ver FROM arcade_game_versions WHERE game_id = ?'
      )
        .bind(targetId)
        .first<{ max_ver: number }>();
      const nextVer = (Number(verRow?.max_ver) || 0) + 1;
      const summary =
        typeof body.promptSummary === 'string' ? body.promptSummary.trim().slice(0, 120) : '';

      await env.DB.prepare(
        `INSERT INTO arcade_game_versions (id, game_id, version_num, spec_json, prompt_summary, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
        .bind(`${targetId}_v${nextVer}`, targetId, nextVer, specJson, summary, now)
        .run();

      const saved = await env.DB.prepare('SELECT * FROM arcade_games WHERE id = ?')
        .bind(targetId)
        .first<GameRow>();

      return jsonResponse(
        {
          game: saved ? mapGameRow(saved) : null,
          verifiedChecks: verified.checks,
        },
        existing ? 200 : 201
      );
    }

    const gameSlugMatch = path.match(/^\/api\/games\/([a-z0-9_-]{3,48})(\/(remix|play))?$/i);
    if (gameSlugMatch) {
      const slug = gameSlugMatch[1].toLowerCase();
      const action = gameSlugMatch[3] ?? '';
      if (!isValidSlug(slug)) {
        return jsonResponse({ error: 'Invalid game slug.' }, 400);
      }

      if (!action && method === 'GET') {
        const row = await env.DB.prepare('SELECT * FROM arcade_games WHERE slug = ?')
          .bind(slug)
          .first<GameRow>();
        if (!row) return jsonResponse({ error: 'Game not found.' }, 404);
        return jsonResponse({ game: mapGameRow(row) });
      }

      if (action === 'play' && method === 'POST') {
        await env.DB.prepare('UPDATE arcade_games SET play_count = play_count + 1 WHERE slug = ?')
          .bind(slug)
          .run();
        return jsonResponse({ ok: true });
      }

      if (action === 'remix' && method === 'POST') {
        const body = await readJsonBody(request);
        const parent = await env.DB.prepare('SELECT * FROM arcade_games WHERE slug = ?')
          .bind(slug)
          .first<GameRow>();
        if (!parent) return jsonResponse({ error: 'Source game not found.' }, 404);

        const author =
          typeof body.author === 'string' && body.author.trim()
            ? body.author.trim().slice(0, 28)
            : 'Player';
        const parentSpec = validateAndNormalizeGameSpec(JSON.parse(parent.spec_json));
        const newId = generateGameSpecId();
        const remixTitle = `${parentSpec.title} Remix`.slice(0, 32);
        const newSlug = slugifyName(remixTitle, 'remix');
        const remixSpec = validateAndNormalizeGameSpec(
          { ...parentSpec, id: newId, title: remixTitle, author, createdAt: Date.now() },
          author
        );
        const now = Date.now();

        await env.DB.prepare(
          `INSERT INTO arcade_games
           (id, slug, title, author_name, mechanic, environment, template_kind, visibility, schema_version, spec_json, parent_game_id, play_count, remix_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'user', 'public', 2, ?, ?, 0, 0, ?, ?)`
        )
          .bind(
            newId,
            newSlug,
            remixSpec.title,
            author,
            remixSpec.mechanic,
            remixSpec.visuals.environment,
            JSON.stringify(remixSpec),
            parent.id,
            now,
            now
          )
          .run();

        await env.DB.prepare('UPDATE arcade_games SET remix_count = remix_count + 1 WHERE id = ?')
          .bind(parent.id)
          .run();

        const created = await env.DB.prepare('SELECT * FROM arcade_games WHERE id = ?')
          .bind(newId)
          .first<GameRow>();
        return jsonResponse({ game: created ? mapGameRow(created) : null }, 201);
      }

      if (!action && method === 'DELETE') {
        const row = await env.DB.prepare('SELECT id, template_kind FROM arcade_games WHERE slug = ?')
          .bind(slug)
          .first<{ id: string; template_kind: TemplateKind }>();
        if (!row) return jsonResponse({ error: 'Game not found.' }, 404);
        if (row.template_kind === 'system' && !isAuthorizedAdmin(request, env)) {
          return jsonResponse({ error: 'Admin authorization required to delete system templates.' }, 403);
        }
        await env.DB.prepare('DELETE FROM arcade_games WHERE id = ?').bind(row.id).run();
        return jsonResponse({ ok: true });
      }
    }

    // ==================== /api/assets ====================
    if (path === '/api/assets' && method === 'GET') {
      const type = url.searchParams.get('type') ?? 'all';
      const kind = url.searchParams.get('kind') ?? 'all';

      const where: string[] = ['1 = 1'];
      const binds: unknown[] = [];
      if (type === 'world' || type === 'actor' || type === 'audio' || type === 'rule') {
        where.push('asset_type = ?');
        binds.push(type);
      }
      if (kind === 'system' || kind === 'community' || kind === 'user') {
        where.push('template_kind = ?');
        binds.push(kind);
      }

      const sql = `SELECT * FROM arcade_assets WHERE ${where.join(' AND ')} ORDER BY CASE template_kind WHEN 'system' THEN 0 WHEN 'community' THEN 1 ELSE 2 END, updated_at DESC LIMIT 100`;
      const { results } = await env.DB.prepare(sql).bind(...binds).all<AssetRow>();
      return jsonResponse({ assets: results.map(mapAssetRow) });
    }

    if (path === '/api/assets' && method === 'POST') {
      const body = await readJsonBody(request);
      const author =
        typeof body.author === 'string' && body.author.trim()
          ? body.author.trim().slice(0, 28)
          : 'Player';
      const asset = validateAndNormalizeArcadeAsset(body.asset ?? body, author);
      const isAdmin = isAuthorizedAdmin(request, env);
      if (asset.templateKind === 'system' && !isAdmin) {
        return jsonResponse({ error: 'Admin authorization required for system assets.' }, 403);
      }
      const existingAsset = await env.DB.prepare(
        'SELECT id, template_kind FROM arcade_assets WHERE slug = ?'
      )
        .bind(asset.slug)
        .first<{ id: string; template_kind: TemplateKind }>();
      if (existingAsset && existingAsset.template_kind === 'system' && !isAdmin) {
        return jsonResponse({ error: 'System assets cannot be overwritten without admin access.' }, 403);
      }
      const now = Date.now();
      await env.DB.prepare(
        `INSERT INTO arcade_assets
         (id, slug, asset_type, name, description, author_name, template_kind, payload_json, parent_asset_id, usage_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET
           name = excluded.name,
           description = excluded.description,
           payload_json = excluded.payload_json,
           updated_at = excluded.updated_at`
      )
        .bind(
          asset.id,
          asset.slug,
          asset.assetType,
          asset.name,
          asset.description,
          asset.author,
          asset.templateKind,
          JSON.stringify(asset.payload),
          asset.parentAssetId ?? null,
          now,
          now
        )
        .run();

      const saved = await env.DB.prepare('SELECT * FROM arcade_assets WHERE slug = ?')
        .bind(asset.slug)
        .first<AssetRow>();
      return jsonResponse({ asset: saved ? mapAssetRow(saved) : asset }, 201);
    }

    const assetSlugMatch = path.match(/^\/api\/assets\/([a-z0-9_-]{3,48})(\/remix)?$/i);
    if (assetSlugMatch) {
      const slug = assetSlugMatch[1].toLowerCase();
      const isRemix = Boolean(assetSlugMatch[2]);
      if (!isValidSlug(slug)) {
        return jsonResponse({ error: 'Invalid asset slug.' }, 400);
      }

      if (isRemix && method === 'POST') {
        const body = await readJsonBody(request);
        const parent = await env.DB.prepare('SELECT * FROM arcade_assets WHERE slug = ?')
          .bind(slug)
          .first<AssetRow>();
        if (!parent) return jsonResponse({ error: 'Asset not found.' }, 404);
        const author =
          typeof body.author === 'string' && body.author.trim()
            ? body.author.trim().slice(0, 28)
            : 'Player';
        const forked = validateAndNormalizeArcadeAsset(
          {
            assetType: parent.asset_type,
            name: `${parent.name} Remix`,
            description: parent.description,
            author,
            templateKind: 'user',
            parentAssetId: parent.id,
            payload: JSON.parse(parent.payload_json),
          },
          author
        );
        const now = Date.now();
        await env.DB.prepare(
          `INSERT INTO arcade_assets
           (id, slug, asset_type, name, description, author_name, template_kind, payload_json, parent_asset_id, usage_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'user', ?, ?, 0, ?, ?)`
        )
          .bind(
            forked.id,
            forked.slug,
            forked.assetType,
            forked.name,
            forked.description,
            forked.author,
            JSON.stringify(forked.payload),
            parent.id,
            now,
            now
          )
          .run();
        await env.DB.prepare('UPDATE arcade_assets SET usage_count = usage_count + 1 WHERE id = ?')
          .bind(parent.id)
          .run();
        return jsonResponse({ asset: forked }, 201);
      }

      if (!isRemix && method === 'DELETE') {
        const row = await env.DB.prepare('SELECT id, template_kind FROM arcade_assets WHERE slug = ?')
          .bind(slug)
          .first<{ id: string; template_kind: TemplateKind }>();
        if (!row) return jsonResponse({ error: 'Asset not found.' }, 404);
        if (row.template_kind === 'system' && !isAuthorizedAdmin(request, env)) {
          return jsonResponse({ error: 'Admin authorization required to delete system assets.' }, 403);
        }
        await env.DB.prepare('DELETE FROM arcade_assets WHERE id = ?').bind(row.id).run();
        return jsonResponse({ ok: true });
      }
    }

    return jsonResponse({ error: 'Route not found.' }, 404);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Request failed.';
    return jsonResponse({ error: message }, 400);
  }
}
