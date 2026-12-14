/**
 * Local AI Studio preview shim for `apps/web/src/services/ugc-cloud.ts`.
 * Persists published community creations in localStorage during AI Studio preview
 * while matching the exact `CommunityUgcLevelDTO` contract used by Cloudflare D1 in production.
 */

export interface CommunityUgcLevelDTO {
  id: string;
  gameId: string;
  title: string;
  authorName: string;
  payload: Record<string, unknown>;
  verified: boolean;
  verifiedMetric: number | null;
  playsCount: number;
  likesCount: number;
  updatedAt: string;
}

const PREVIEW_COMMUNITY_KEY = 'gamepad_preview_community_ugc_v1';

function readLocalCommunity(): CommunityUgcLevelDTO[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PREVIEW_COMMUNITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CommunityUgcLevelDTO[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCommunity(levels: CommunityUgcLevelDTO[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PREVIEW_COMMUNITY_KEY, JSON.stringify(levels.slice(0, 60)));
  } catch {
    /* ignore */
  }
}

export async function fetchCommunityUgcLevels(
  gameId?: string,
  limit = 24
): Promise<CommunityUgcLevelDTO[]> {
  const all = readLocalCommunity();
  const filtered = gameId ? all.filter((l) => l.gameId === gameId) : all;
  return filtered.slice(0, limit);
}

export async function fetchMyCloudUgc(): Promise<CommunityUgcLevelDTO[]> {
  return readLocalCommunity();
}

export async function saveCloudUgcLevel(input: {
  id: string;
  gameId: string;
  title: string;
  authorName: string;
  payload: Record<string, unknown>;
  verified?: boolean;
  verifiedMetric?: number;
  isPublic?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const existing = readLocalCommunity();
  const idx = existing.findIndex((item) => item.id === input.id);
  const record: CommunityUgcLevelDTO = {
    id: input.id,
    gameId: input.gameId,
    title: input.title,
    authorName: input.authorName,
    payload: input.payload,
    verified: Boolean(input.verified),
    verifiedMetric: typeof input.verifiedMetric === 'number' ? input.verifiedMetric : null,
    playsCount: idx >= 0 ? existing[idx].playsCount : 0,
    likesCount: idx >= 0 ? existing[idx].likesCount : 0,
    updatedAt: new Date().toISOString(),
  };

  if (idx >= 0) {
    existing[idx] = record;
  } else {
    existing.unshift(record);
  }
  writeLocalCommunity(existing);
  return { ok: true };
}

export async function deleteCloudUgcLevel(id: string): Promise<void> {
  writeLocalCommunity(readLocalCommunity().filter((item) => item.id !== id));
}

export async function recordCommunityUgcPlay(id: string): Promise<void> {
  const all = readLocalCommunity().map((item) =>
    item.id === id ? { ...item, playsCount: item.playsCount + 1 } : item
  );
  writeLocalCommunity(all);
}
