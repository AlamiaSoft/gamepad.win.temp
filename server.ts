import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  claimFirstRunAdmin,
  extractBearerToken,
  getAdminAuthStatus,
  loginAdmin,
  revokeAdminToken,
  verifyAdminToken,
} from './server/adminAuth.ts';
import {
  generateGameSpecWithActiveProvider,
  getPublicAiConfig,
  suggestWizardOptionsWithActiveProvider,
  testProviderConnection,
  updateAiConfig,
} from './server/aiProvider.ts';
import {
  type GameSpecEnvironment,
  type GameSpecMechanic,
  validateAndNormalizeGameSpec,
} from './src/lib/creator-studio/gameSpec.ts';
import {
  ArcadeStoreError,
  deleteAsset,
  deleteGame,
  getGameBySlug,
  incrementGamePlay,
  listAssets,
  listGames,
  remixAsset,
  remixGame,
  saveAsset,
  saveGame,
} from './server/arcadeStore.ts';
import type { WizardBrief } from './src/lib/creator-studio/wizardOntology.ts';

const memorySprites = new Map<string, { contentType: string; bytes: Buffer }>();
const MAX_SPRITE_BINARY_BYTES = 128 * 1024;

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Public read-only status of the active AI provider (never exposes secrets)
  app.get(['/api/studio/ai/config', '/api/ai-builder/config'], (_req, res) => {
    const cfg = getPublicAiConfig();
    res.json({
      provider: cfg.provider,
      model: cfg.model,
      keyConfigured: cfg.keyConfigured,
      apiKeyEnvVar: cfg.apiKeyEnvVar,
    });
  });

  // Contextual Deterministic + AI-suggested options for the 4-step Game Builder wizard
  app.post(['/api/studio/ai/suggest', '/api/ai-builder/suggest'], async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const worldId =
        typeof body.worldId === 'string'
          ? (body.worldId as GameSpecEnvironment | 'custom')
          : 'ocean';
      const customWorld =
        typeof body.customWorld === 'string' ? body.customWorld.trim().slice(0, 120) : undefined;
      const mechanic =
        typeof body.mechanic === 'string' ? (body.mechanic as GameSpecMechanic) : undefined;
      const hero = typeof body.hero === 'string' ? body.hero.trim().slice(0, 60) : undefined;

      const suggestions = await suggestWizardOptionsWithActiveProvider({
        worldId,
        customWorld,
        mechanic,
        hero,
      });
      res.json(suggestions);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Suggestion generation failed.';
      res.status(502).json({ error: message });
    }
  });

  // Natural-language or structured Wizard GameSpec generation / iterative refinement
  app.post(['/api/studio/ai/generate', '/api/ai-builder/generate'], async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const wizardBrief =
        body.wizardBrief && typeof body.wizardBrief === 'object'
          ? (body.wizardBrief as WizardBrief)
          : null;
      const author = typeof body.author === 'string' ? body.author.trim().slice(0, 24) : 'Player';
      const currentSpec =
        body.currentSpec && typeof body.currentSpec === 'object'
          ? validateAndNormalizeGameSpec(body.currentSpec, author)
          : null;

      if (!wizardBrief && (prompt.length < 3 || prompt.length > 800)) {
        res.status(400).json({ error: 'Prompt must be between 3 and 800 characters.' });
        return;
      }

      const result = await generateGameSpecWithActiveProvider({
        prompt,
        wizardBrief,
        author,
        currentSpec,
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI generation failed.';
      const status = message.includes('not configured') ? 503 : 502;
      res.status(status).json({ error: message });
    }
  });

  // Admin auth status, first-run claim, login, logout
  app.get(['/api/studio/admin/auth/status', '/api/admin/auth/status'], (req, res) => {
    const token = extractBearerToken(req.header('Authorization'));
    res.json(getAdminAuthStatus(token));
  });

  app.post(['/api/studio/admin/auth/claim', '/api/admin/auth/claim'], (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = claimFirstRunAdmin(passcode);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.post(['/api/studio/admin/auth/login', '/api/admin/auth/login'], (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = loginAdmin(passcode);
    if (!result.ok) {
      res.status(401).json({ error: result.error });
      return;
    }
    res.json({ token: result.token });
  });

  app.post(['/api/studio/admin/auth/logout', '/api/admin/auth/logout'], (req, res) => {
    const token = extractBearerToken(req.header('Authorization'));
    revokeAdminToken(token);
    res.json({ ok: true });
  });

  // Protected Admin AI Provider Configuration
  app.get(['/api/studio/admin/ai-config', '/api/admin/ai-config'], (req, res) => {
    const token = extractBearerToken(req.header('Authorization'));
    if (!verifyAdminToken(token)) {
      res.status(401).json({ error: 'Admin sign-in required.' });
      return;
    }
    res.json(getPublicAiConfig());
  });

  app.post(['/api/studio/admin/ai-config', '/api/admin/ai-config'], (req, res) => {
    const token = extractBearerToken(req.header('Authorization'));
    if (!verifyAdminToken(token)) {
      res.status(401).json({ error: 'Admin sign-in required.' });
      return;
    }
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      updateAiConfig({
        provider: body.provider,
        model: body.model,
        baseUrl: body.baseUrl,
        apiKeyEnvVar: body.apiKeyEnvVar,
      });
      res.json(getPublicAiConfig());
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid provider settings.';
      res.status(400).json({ error: message });
    }
  });

  app.post(['/api/studio/admin/ai-config/test', '/api/admin/ai-config/test'], async (req, res) => {
    const token = extractBearerToken(req.header('Authorization'));
    if (!verifyAdminToken(token)) {
      res.status(401).json({ error: 'Admin sign-in required.' });
      return;
    }
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await testProviderConnection(body);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection test failed.';
      res.status(502).json({ error: message });
    }
  });

  // ==================== Games & Modular Assets Library API (Cloudflare D1 Dev Parity) ====================
  app.get(['/api/studio/games', '/api/games'], (req, res) => {
    const kind = typeof req.query.kind === 'string' ? req.query.kind : 'all';
    const mechanic = typeof req.query.mechanic === 'string' ? req.query.mechanic : '';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ games: listGames({ kind, mechanic, q }) });
  });

  app.post(['/api/studio/games', '/api/games'], (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const isAdmin = verifyAdminToken(extractBearerToken(req.header('Authorization')));
      const result = saveGame({
        rawSpec: body.spec ?? body,
        slug: typeof body.slug === 'string' ? body.slug : undefined,
        author: typeof body.author === 'string' ? body.author : undefined,
        templateKind: body.templateKind,
        visibility: body.visibility,
        promptSummary: body.promptSummary,
        isAdmin,
      });
      res.status(result.created ? 201 : 200).json({
        game: result.game,
        verifiedChecks: result.verifiedChecks,
      });
    } catch (err) {
      if (err instanceof ArcadeStoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not save game.' });
    }
  });

  app.get(['/api/studio/games/:slug', '/api/games/:slug'], (req, res) => {
    const game = getGameBySlug(req.params.slug);
    if (!game) {
      res.status(404).json({ error: 'Game not found.' });
      return;
    }
    res.json({ game });
  });

  app.post(['/api/studio/games/:slug/play', '/api/games/:slug/play'], (req, res) => {
    incrementGamePlay(req.params.slug);
    res.json({ ok: true });
  });

  app.post(['/api/studio/games/:slug/remix', '/api/games/:slug/remix'], (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const game = remixGame(
        req.params.slug,
        typeof body.author === 'string' ? body.author : undefined
      );
      res.status(201).json({ game });
    } catch (err) {
      if (err instanceof ArcadeStoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Remix failed.' });
    }
  });

  app.delete(['/api/studio/games/:slug', '/api/games/:slug'], (req, res) => {
    try {
      const isAdmin = verifyAdminToken(extractBearerToken(req.header('Authorization')));
      deleteGame(req.params.slug, isAdmin);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof ArcadeStoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Delete failed.' });
    }
  });

  app.get(['/api/studio/assets', '/api/assets'], (req, res) => {
    const type = typeof req.query.type === 'string' ? req.query.type : 'all';
    const kind = typeof req.query.kind === 'string' ? req.query.kind : 'all';
    res.json({ assets: listAssets({ type, kind }) });
  });

  app.post(['/api/studio/assets', '/api/assets'], (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const isAdmin = verifyAdminToken(extractBearerToken(req.header('Authorization')));
      const asset = saveAsset({
        rawAsset: body.asset ?? body,
        author: typeof body.author === 'string' ? body.author : undefined,
        isAdmin,
      });
      res.status(201).json({ asset });
    } catch (err) {
      if (err instanceof ArcadeStoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not save asset.' });
    }
  });

  app.post(['/api/studio/assets/:slug/remix', '/api/assets/:slug/remix'], (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const asset = remixAsset(
        req.params.slug,
        typeof body.author === 'string' ? body.author : undefined
      );
      res.status(201).json({ asset });
    } catch (err) {
      if (err instanceof ArcadeStoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Asset remix failed.' });
    }
  });

  app.delete(['/api/studio/assets/:slug', '/api/assets/:slug'], (req, res) => {
    try {
      const isAdmin = verifyAdminToken(extractBearerToken(req.header('Authorization')));
      deleteAsset(req.params.slug, isAdmin);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof ArcadeStoreError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(400).json({ error: err instanceof Error ? err.message : 'Delete failed.' });
    }
  });

  // Creator Studio V2 sprite upload & serving (dev parity with Cloudflare R2/D1)
  app.post('/api/studio/sprites', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
    const match = dataUrl.match(/^data:(image\/(?:webp|png));base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Expected base64 image/webp or image/png dataUrl.' });
      return;
    }
    const contentType = match[1].toLowerCase();
    const ext = contentType === 'image/png' ? 'png' : 'webp';
    const bytes = Buffer.from(match[2], 'base64');
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_SPRITE_BINARY_BYTES) {
      res.status(400).json({ error: 'Sprite image must be non-empty and under 128 KB.' });
      return;
    }
    const rand = Math.random().toString(36).slice(2, 8);
    const id = `spr_${Date.now().toString(36)}_${rand}`;
    const filename = `${id}.${ext}`;
    memorySprites.set(id, { contentType, bytes });
    res.status(201).json({
      id,
      url: `/api/studio/sprites/${filename}`,
      byteSize: bytes.byteLength,
      storage: 'memory',
    });
  });

  app.get('/api/studio/sprites/:file', (req, res) => {
    const match = req.params.file.match(/^([a-z0-9_-]{4,48})\.(webp|png)$/i);
    if (!match) {
      res.status(400).json({ error: 'Invalid sprite filename.' });
      return;
    }
    const hit = memorySprites.get(match[1]);
    if (!hit) {
      res.status(404).json({ error: 'Sprite not found.' });
      return;
    }
    res.setHeader('Content-Type', hit.contentType);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(hit.bytes);
  });

  // Never let unknown /api/* requests fall through to Vite's HTML SPA fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // Serve Vite dev middleware in dev or static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GamePad.Win server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
