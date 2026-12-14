import crypto from 'node:crypto';

interface SessionRecord {
  expiresAt: number;
}

interface ClaimedHash {
  salt: string;
  hashHex: string;
}

const SESSION_TTL_MS = 4 * 60 * 60 * 1000;
const sessions = new Map<string, SessionRecord>();
let claimedAdmin: ClaimedHash | null = null;

function hashWithSalt(passcode: string, salt: string): Buffer {
  return crypto.scryptSync(passcode, salt, 64);
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function getAdminAuthStatus(bearerToken: string | null): {
  mode: 'env' | 'claimed' | 'claim_required';
  authenticated: boolean;
} {
  const envConfigured = isEnvPasscodeConfigured();
  const mode = envConfigured ? 'env' : claimedAdmin ? 'claimed' : 'claim_required';
  const authenticated = verifyAdminToken(bearerToken);
  return { mode, authenticated };
}

export function claimFirstRunAdmin(passcode: string): { ok: true; token: string } | { ok: false; error: string } {
  if (isEnvPasscodeConfigured()) {
    return { ok: false, error: 'Admin passcode is managed via server environment settings.' };
  }
  if (claimedAdmin) {
    return { ok: false, error: 'Admin passcode has already been claimed. Please sign in.' };
  }
  const trimmed = passcode.trim();
  if (trimmed.length < 8 || trimmed.length > 128) {
    return { ok: false, error: 'Choose an admin passcode between 8 and 128 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = hashWithSalt(trimmed, salt).toString('hex');
  claimedAdmin = { salt, hashHex };
  return { ok: true, token: issueSessionToken() };
}

export function loginAdmin(passcode: string): { ok: true; token: string } | { ok: false; error: string } {
  const trimmed = passcode.trim();
  if (!trimmed) {
    return { ok: false, error: 'Passcode is required.' };
  }

  if (isEnvPasscodeConfigured()) {
    const expected = process.env.ADMIN_PASSCODE!.trim();
    if (!constantTimeStringEqual(trimmed, expected)) {
      return { ok: false, error: 'Invalid admin passcode.' };
    }
    return { ok: true, token: issueSessionToken() };
  }

  if (!claimedAdmin) {
    return { ok: false, error: 'No admin passcode configured yet. Claim admin access first.' };
  }

  const candidate = hashWithSalt(trimmed, claimedAdmin.salt);
  const stored = Buffer.from(claimedAdmin.hashHex, 'hex');
  if (candidate.length !== stored.length || !crypto.timingSafeEqual(candidate, stored)) {
    return { ok: false, error: 'Invalid admin passcode.' };
  }
  return { ok: true, token: issueSessionToken() };
}

function issueSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

export function verifyAdminToken(token: string | null): boolean {
  if (!token) return false;
  const rec = sessions.get(token);
  if (!rec) return false;
  if (Date.now() > rec.expiresAt) {
    sessions.delete(token);
    return false;
  }
  return true;
}

export function revokeAdminToken(token: string | null): void {
  if (token) sessions.delete(token);
}

export function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+([a-fA-F0-9]{32,128})$/);
  return match ? match[1] : null;
}
