/**
 * Local Express Dev Parity Store for Games & Modular Assets
 *
 * Mirrors the exact REST & data contract of `cloudflare/workerArcadeApi.ts` + Cloudflare D1
 * so Creator Studio works seamlessly in preview and deploys to Cloudflare Workers + D1
 * with zero frontend changes.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  type ArcadeAssetRecord,
  type ArcadeGameRecord,
  isValidSlug,
  slugifyName,
  SYSTEM_ARCADE_ASSETS,
  type TemplateKind,
  validateAndNormalizeArcadeAsset,
} from '../src/lib/creator-studio/arcadeAssets.ts';
import {
  GAME_SPEC_PRESETS,
  generateGameSpecId,
  validateAndNormalizeGameSpec,
} from '../src/lib/creator-studio/gameSpec.ts';
import { verifyAndRepairGameSpec } from '../src/lib/creator-studio/gameSpecVerifier.ts';

interface GameVersionEntry {
  id: string;
  gameId: string;
  versionNum: number;
  specJson: string;
  promptSummary: string;
  createdAt: number;
}

interface PersistedArcadeStore {
  games: ArcadeGameRecord[];
  versions: GameVersionEntry[];
  assets: ArcadeAssetRecord[];
}

export class ArcadeStoreError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'arcade-store.json');

function stableSystemSlug(input: string, prefix: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  return `${prefix}-${cleaned || 'template'}`;
}

function buildSeededGames(): ArcadeGameRecord[] {
  const now = Date.now();
  return GAME_SPEC_PRESETS.map((preset, idx) => {
    const verified = verifyAndRepairGameSpec(validateAndNormalizeGameSpec(preset, 'System')).spec;
    return {
      id: verified.id || `sys_game_${idx + 1}`,
      slug: stableSystemSlug(verified.title, 'system'),
      title: verified.title,
      author: 'System',
      mechanic: verified.mechanic,
      environment: verified.visuals.environment,
      templateKind: 'system',
      parentGameId: null,
      visibility: 'public',
      playCount: 0,
      remixCount: 0,
      createdAt: now - (GAME_SPEC_PRESETS.length - idx) * 1000,
      updatedAt: now - (GAME_SPEC_PRESETS.length - idx) * 1000,
      spec: verified,
    };
  });
}

let storeCache: PersistedArcadeStore | null = null;

function loadStore(): PersistedArcadeStore {
  if (storeCache) return storeCache;

  const seededGames = buildSeededGames();
  const seededAssets = SYSTEM_ARCADE_ASSETS.map((a) => ({ ...a }));

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedArcadeStore>;
      const games = Array.isArray(parsed.games) ? parsed.games : [];
      const assets = Array.isArray(parsed.assets) ? parsed.assets : [];
      const versions = Array.isArray(parsed.versions) ? parsed.versions : [];

      // Ensure built-in system templates exist if missing
      const existingGameSlugs = new Set(games.map((g) => g.slug));
      for (const seed of seededGames) {
        if (!existingGameSlugs.has(seed.slug)) games.push(seed);
      }
      const existingAssetSlugs = new Set(assets.map((a) => a.slug));
      for (const seed of seededAssets) {
        if (!existingAssetSlugs.has(seed.slug)) assets.push(seed);
      }

      storeCache = { games, versions, assets };
      return storeCache;
    }
  } catch {
    // Fall back to fresh seeded store if local cache is unreadable
  }

  storeCache = {
    games: seededGames,
    versions: [],
    assets: seededAssets,
  };
  persistStore();
  return storeCache;
}

function persistStore(): void {
  if (!storeCache) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(storeCache, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only runtimes; in-memory store stays active
  }
}

const KIND_ORDER: Record<TemplateKind, number> = {
  system: 0,
  community: 1,
  user: 2,
};

export function listGames(filters: {
  kind?: string;
  mechanic?: string;
  q?: string;
}): ArcadeGameRecord[] {
  const store = loadStore();
  const kind = filters.kind ?? 'all';
  const mechanic = (filters.mechanic ?? '').trim();
  const q = (filters.q ?? '').trim().toLowerCase();

  return store.games
    .filter((g) => {
      if (g.visibility !== 'public') return false;
      if ((kind === 'system' || kind === 'community' || kind === 'user') && g.templateKind !== kind) {
        return false;
      }
      if (mechanic && g.mechanic !== mechanic) return false;
      if (q && !g.title.toLowerCase().includes(q) && !g.author.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => KIND_ORDER[a.templateKind] - KIND_ORDER[b.templateKind] || b.updatedAt - a.updatedAt)
    .slice(0, 80);
}

export function getGameBySlug(slug: string): ArcadeGameRecord | null {
  const clean = slug.trim().toLowerCase();
  if (!isValidSlug(clean)) return null;
  const store = loadStore();
  return store.games.find((g) => g.slug === clean) ?? null;
}

export function saveGame(input: {
  rawSpec: unknown;
  slug?: string;
  author?: string;
  templateKind?: unknown;
  visibility?: unknown;
  promptSummary?: unknown;
  isAdmin: boolean;
}): { game: ArcadeGameRecord; verifiedChecks: string[]; created: boolean } {
  const store = loadStore();
  const author =
    typeof input.author === 'string' && input.author.trim()
      ? input.author.trim().slice(0, 28)
      : 'Player';

  let templateKind: TemplateKind = input.templateKind === 'community' ? 'community' : 'user';
  if (input.templateKind === 'system') {
    if (!input.isAdmin) {
      throw new ArcadeStoreError(403, 'Admin authorization required for system templates.');
    }
    templateKind = 'system';
  }

  const normalized = validateAndNormalizeGameSpec(input.rawSpec, author);
  const verified = verifyAndRepairGameSpec(normalized);
  const now = Date.now();
  const rawSlug = typeof input.slug === 'string' ? input.slug.trim().toLowerCase() : '';
  const slug = isValidSlug(rawSlug) ? rawSlug : slugifyName(verified.spec.title, 'game');
  const visibility: 'public' | 'unlisted' =
    input.visibility === 'unlisted' ? 'unlisted' : 'public';

  const existingIdx = store.games.findIndex((g) => g.slug === slug);
  const existing = existingIdx >= 0 ? store.games[existingIdx] : null;
  if (existing && existing.templateKind === 'system' && !input.isAdmin) {
    throw new ArcadeStoreError(403, 'System templates cannot be overwritten without admin access.');
  }

  const targetId = existing ? existing.id : verified.spec.id || generateGameSpecId();
  const specWithId = { ...verified.spec, id: targetId };

  const record: ArcadeGameRecord = {
    id: targetId,
    slug,
    title: specWithId.title,
    author,
    mechanic: specWithId.mechanic,
    environment: specWithId.visuals.environment,
    templateKind,
    parentGameId: existing?.parentGameId ?? null,
    visibility,
    playCount: existing?.playCount ?? 0,
    remixCount: existing?.remixCount ?? 0,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    spec: specWithId,
  };

  if (existingIdx >= 0) {
    store.games[existingIdx] = record;
  } else {
    store.games.unshift(record);
  }

  const maxVer = store.versions
    .filter((v) => v.gameId === targetId)
    .reduce((acc, v) => Math.max(acc, v.versionNum), 0);
  const nextVer = maxVer + 1;
  const summary =
    typeof input.promptSummary === 'string' ? input.promptSummary.trim().slice(0, 120) : '';

  store.versions.push({
    id: `${targetId}_v${nextVer}`,
    gameId: targetId,
    versionNum: nextVer,
    specJson: JSON.stringify(specWithId),
    promptSummary: summary,
    createdAt: now,
  });

  persistStore();
  return { game: record, verifiedChecks: verified.checks, created: !existing };
}

export function remixGame(slug: string, authorInput?: string): ArcadeGameRecord {
  const clean = slug.trim().toLowerCase();
  if (!isValidSlug(clean)) throw new ArcadeStoreError(400, 'Invalid game slug.');

  const store = loadStore();
  const parent = store.games.find((g) => g.slug === clean);
  if (!parent) throw new ArcadeStoreError(404, 'Source game not found.');

  const author =
    typeof authorInput === 'string' && authorInput.trim()
      ? authorInput.trim().slice(0, 28)
      : 'Player';
  const newId = generateGameSpecId();
  const remixTitle = `${parent.spec.title} Remix`.slice(0, 32);
  const newSlug = slugifyName(remixTitle, 'remix');
  const remixSpec = validateAndNormalizeGameSpec(
    { ...parent.spec, id: newId, title: remixTitle, author, createdAt: Date.now() },
    author
  );
  const now = Date.now();

  const forked: ArcadeGameRecord = {
    id: newId,
    slug: newSlug,
    title: remixSpec.title,
    author,
    mechanic: remixSpec.mechanic,
    environment: remixSpec.visuals.environment,
    templateKind: 'user',
    parentGameId: parent.id,
    visibility: 'public',
    playCount: 0,
    remixCount: 0,
    createdAt: now,
    updatedAt: now,
    spec: remixSpec,
  };

  parent.remixCount += 1;
  store.games.unshift(forked);
  persistStore();
  return forked;
}

export function incrementGamePlay(slug: string): boolean {
  const clean = slug.trim().toLowerCase();
  if (!isValidSlug(clean)) return false;
  const store = loadStore();
  const found = store.games.find((g) => g.slug === clean);
  if (!found) return false;
  found.playCount += 1;
  persistStore();
  return true;
}

export function deleteGame(slug: string, isAdmin: boolean): void {
  const clean = slug.trim().toLowerCase();
  if (!isValidSlug(clean)) throw new ArcadeStoreError(400, 'Invalid game slug.');
  const store = loadStore();
  const idx = store.games.findIndex((g) => g.slug === clean);
  if (idx < 0) throw new ArcadeStoreError(404, 'Game not found.');
  if (store.games[idx].templateKind === 'system' && !isAdmin) {
    throw new ArcadeStoreError(403, 'Admin authorization required to delete system templates.');
  }
  const removedId = store.games[idx].id;
  store.games.splice(idx, 1);
  store.versions = store.versions.filter((v) => v.gameId !== removedId);
  persistStore();
}

export function listAssets(filters: { type?: string; kind?: string }): ArcadeAssetRecord[] {
  const store = loadStore();
  const type = filters.type ?? 'all';
  const kind = filters.kind ?? 'all';

  return store.assets
    .filter((a) => {
      if (
        (type === 'world' || type === 'actor' || type === 'audio' || type === 'rule') &&
        a.assetType !== type
      ) {
        return false;
      }
      if ((kind === 'system' || kind === 'community' || kind === 'user') && a.templateKind !== kind) {
        return false;
      }
      return true;
    })
    .sort((a, b) => KIND_ORDER[a.templateKind] - KIND_ORDER[b.templateKind] || b.updatedAt - a.updatedAt)
    .slice(0, 100);
}

export function saveAsset(input: {
  rawAsset: unknown;
  author?: string;
  isAdmin: boolean;
}): ArcadeAssetRecord {
  const store = loadStore();
  const author =
    typeof input.author === 'string' && input.author.trim()
      ? input.author.trim().slice(0, 28)
      : 'Player';
  const asset = validateAndNormalizeArcadeAsset(input.rawAsset, author);

  if (asset.templateKind === 'system' && !input.isAdmin) {
    throw new ArcadeStoreError(403, 'Admin authorization required for system assets.');
  }

  const existingIdx = store.assets.findIndex((a) => a.slug === asset.slug);
  if (existingIdx >= 0 && store.assets[existingIdx].templateKind === 'system' && !input.isAdmin) {
    throw new ArcadeStoreError(403, 'System assets cannot be overwritten without admin access.');
  }

  const now = Date.now();
  const saved: ArcadeAssetRecord = {
    ...asset,
    createdAt: existingIdx >= 0 ? store.assets[existingIdx].createdAt : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    store.assets[existingIdx] = saved;
  } else {
    store.assets.unshift(saved);
  }

  persistStore();
  return saved;
}

export function remixAsset(slug: string, authorInput?: string): ArcadeAssetRecord {
  const clean = slug.trim().toLowerCase();
  if (!isValidSlug(clean)) throw new ArcadeStoreError(400, 'Invalid asset slug.');

  const store = loadStore();
  const parent = store.assets.find((a) => a.slug === clean);
  if (!parent) throw new ArcadeStoreError(404, 'Asset not found.');

  const author =
    typeof authorInput === 'string' && authorInput.trim()
      ? authorInput.trim().slice(0, 28)
      : 'Player';
  const forked = validateAndNormalizeArcadeAsset(
    {
      assetType: parent.assetType,
      name: `${parent.name} Remix`,
      description: parent.description,
      author,
      templateKind: 'user',
      parentAssetId: parent.id,
      payload: parent.payload,
    },
    author
  );

  parent.usageCount += 1;
  store.assets.unshift(forked);
  persistStore();
  return forked;
}

export function deleteAsset(slug: string, isAdmin: boolean): void {
  const clean = slug.trim().toLowerCase();
  if (!isValidSlug(clean)) throw new ArcadeStoreError(400, 'Invalid asset slug.');
  const store = loadStore();
  const idx = store.assets.findIndex((a) => a.slug === clean);
  if (idx < 0) throw new ArcadeStoreError(404, 'Asset not found.');
  if (store.assets[idx].templateKind === 'system' && !isAdmin) {
    throw new ArcadeStoreError(403, 'Admin authorization required to delete system assets.');
  }
  store.assets.splice(idx, 1);
  persistStore();
}
