import { GoogleGenAI } from '@google/genai';
import {
  generateGameSpecId,
  type GameSpecEnvironment,
  type GameSpecMechanic,
  type GameSpecV1,
  validateAndNormalizeGameSpec,
} from '../src/lib/creator-studio/gameSpec.ts';
import { verifyAndRepairGameSpec } from '../src/lib/creator-studio/gameSpecVerifier.ts';
import {
  getDeterministicSuggestions,
  type WizardAiSuggestions,
  type WizardBrief,
} from '../src/lib/creator-studio/wizardOntology.ts';

export type AiProviderId =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'openrouter'
  | 'openai_compatible';

export interface AiProviderConfig {
  provider: AiProviderId;
  model: string;
  baseUrl: string;
  apiKeyEnvVar: string;
  updatedAt: number;
}

export interface AiProviderPreset {
  id: AiProviderId;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultBaseUrl: string;
  defaultEnvVar: string;
  supportsCustomBaseUrl: boolean;
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    suggestedModels: ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'],
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    defaultEnvVar: 'GEMINI_API_KEY',
    supportsCustomBaseUrl: false,
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4.1-mini',
    suggestedModels: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o-mini'],
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultEnvVar: 'OPENAI_API_KEY',
    supportsCustomBaseUrl: false,
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultModel: 'claude-sonnet-4-20250514',
    suggestedModels: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-latest'],
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultEnvVar: 'ANTHROPIC_API_KEY',
    supportsCustomBaseUrl: false,
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultModel: 'openai/gpt-4.1-mini',
    suggestedModels: [
      'openai/gpt-4.1-mini',
      'anthropic/claude-sonnet-4',
      'deepseek/deepseek-chat',
      'meta-llama/llama-3.3-70b-instruct',
    ],
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultEnvVar: 'OPENROUTER_API_KEY',
    supportsCustomBaseUrl: false,
  },
  {
    id: 'openai_compatible',
    label: 'OpenAI-Compatible Gateway',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: [
      'llama-3.3-70b-versatile',
      'deepseek-chat',
      'mistral-small-latest',
    ],
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultEnvVar: 'CUSTOM_LLM_API_KEY',
    supportsCustomBaseUrl: true,
  },
];

/**
 * Explicit allowlist of public HTTPS LLM provider hosts to prevent SSRF.
 */
const ALLOWED_PROVIDER_HOSTS = new Set<string>([
  'generativelanguage.googleapis.com',
  'api.openai.com',
  'api.anthropic.com',
  'openrouter.ai',
  'api.groq.com',
  'api.together.xyz',
  'api.fireworks.ai',
  'api.deepseek.com',
  'api.mistral.ai',
  'gateway.ai.cloudflare.com',
]);

const ENV_VAR_NAME_RE = /^[A-Z][A-Z0-9_]{1,48}$/;
const MODEL_NAME_RE = /^[a-zA-Z0-9._:/-]{2,96}$/;

let activeConfig: AiProviderConfig = {
  provider: 'gemini',
  model: 'gemini-3.5-flash-lite',
  baseUrl: 'https://generativelanguage.googleapis.com',
  apiKeyEnvVar: 'GEMINI_API_KEY',
  updatedAt: Date.now(),
};

export function validateProviderBaseUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Base URL must be a valid HTTPS URL.');
  }
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS provider endpoints are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('Provider URLs must not contain embedded credentials.');
  }
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_PROVIDER_HOSTS.has(host)) {
    throw new Error(
      `Host "${host}" is not on the approved public LLM gateway allowlist.`
    );
  }
  return parsed.toString().replace(/\/+$/, '');
}

function resolveValidatedConfig(input: {
  provider: unknown;
  model: unknown;
  baseUrl?: unknown;
  apiKeyEnvVar?: unknown;
}): AiProviderConfig {
  const preset = AI_PROVIDER_PRESETS.find((p) => p.id === input.provider);
  if (!preset) {
    throw new Error('Unsupported AI provider selected.');
  }

  const modelStr = typeof input.model === 'string' ? input.model.trim() : '';
  if (!MODEL_NAME_RE.test(modelStr)) {
    throw new Error('Model ID contains invalid characters or is empty.');
  }

  const envVarStr =
    typeof input.apiKeyEnvVar === 'string' && input.apiKeyEnvVar.trim()
      ? input.apiKeyEnvVar.trim().toUpperCase()
      : preset.defaultEnvVar;
  if (!ENV_VAR_NAME_RE.test(envVarStr)) {
    throw new Error(
      'API key environment variable name must be uppercase letters, numbers, and underscores.'
    );
  }

  const baseUrlStr = preset.supportsCustomBaseUrl
    ? validateProviderBaseUrl(
        typeof input.baseUrl === 'string' && input.baseUrl.trim()
          ? input.baseUrl
          : preset.defaultBaseUrl
      )
    : preset.defaultBaseUrl;

  return {
    provider: preset.id,
    model: modelStr,
    baseUrl: baseUrlStr,
    apiKeyEnvVar: envVarStr,
    updatedAt: Date.now(),
  };
}

export function getPublicAiConfig(): AiProviderConfig & {
  keyConfigured: boolean;
  presets: AiProviderPreset[];
  allowedHosts: string[];
} {
  const keyVal = process.env[activeConfig.apiKeyEnvVar];
  const keyConfigured = Boolean(
    keyVal && keyVal.trim().length > 4 && !keyVal.trim().startsWith('MY_')
  );
  return {
    ...activeConfig,
    keyConfigured,
    presets: AI_PROVIDER_PRESETS,
    allowedHosts: Array.from(ALLOWED_PROVIDER_HOSTS),
  };
}

export function updateAiConfig(input: {
  provider: unknown;
  model: unknown;
  baseUrl?: unknown;
  apiKeyEnvVar?: unknown;
}): AiProviderConfig {
  activeConfig = resolveValidatedConfig(input);
  return activeConfig;
}

const SYSTEM_PROMPT = `You are the GamePad.Win AI Game Designer (GameSpec V2).
Convert a user's plain-English game idea or structured 4-step Game Blueprint into a single coherent, playable JSON object conforming strictly to GameSpecV1.
Return ONLY valid JSON with NO markdown fences and NO extra prose.

GameSpecV1 JSON schema:
{
  "version": 1,
  "title": "Short punchy game title (max 32 chars)",
  "tagline": "Concise 1-line hook (max 80 chars)",
  "mechanic": "tile_maze" | "road_racer" | "platformer" | "sky_dodge" | "dodge_collect" | "lane_runner" | "brick_breaker" | "arena_shooter" | "tap_fly" | "target_flick",
  "theme": {
    "bgTop": "#RRGGBB sky/backdrop top color matching the world",
    "bgBottom": "#RRGGBB sky/backdrop bottom color matching the world",
    "accent": "#RRGGBB vibrant accent",
    "playerColor": "#RRGGBB vivid hero primary color contrasting strongly with bg",
    "targetColor": "#RRGGBB bright collectible color",
    "hazardColor": "#RRGGBB unmistakable enemy/hazard primary color",
    "gridOpacity": 0.0 for natural worlds (sky/jungle/meadow/city/ocean/desert/space/volcano), 0.12-0.22 for cyber/retro,
    "style": "daylight" | "neon" | "retro" | "pastel" | "minimal" | "space"
  },
  "visuals": {
    "environment": "meadow" | "city" | "ocean" | "sky" | "jungle" | "space" | "volcano" | "desert" | "cyber" | "retro",
    "playerSprite": "duck" | "parrot" | "starfish" | "car" | "bird" | "dragon" | "jet" | "rocket" | "hero" | "fish" | "wizard" | "ship" | "orb" | "paddle" | "cube",
    "playerSecondaryColor": "#RRGGBB wing/crest/bill/stripe secondary color",
    "hazardSprite": "eagle" | "octopus" | "police" | "shark" | "car" | "meteor" | "missile" | "drone" | "ghost" | "fireball" | "spike" | "pillar",
    "hazardSecondaryColor": "#RRGGBB enemy detail secondary color",
    "targetSprite": "fruit" | "feather" | "coin" | "star" | "gem" | "bolt" | "ring" | "key" | "nest" | "flag",
    "goalSprite": "nest" | "flag" | "gem" | "star" | "fruit",
    "hazardMode": "enemies" | "gates" | "mixed",
    "playerRig": "OPTIONAL array of 4-10 normalized [-1..1] shapes [{type:'ellipse'|'circle'|'rect'|'triangle'|'star', x, y, w, h, rot, color:'#RRGGBB', anim:'none'|'flap'|'bob'|'spin'|'pulse'|'wag'}] ONLY when hero is a custom creature/object NOT in playerSprite (e.g. penguin, gingerbread knight, UFO, bunny, frog). Omit when built-in playerSprite matches accurately!",
    "hazardRig": "OPTIONAL array of 4-10 shapes ONLY for custom enemies not in hazardSprite (e.g. whale, fox, jellyfish, mummy). Omit when built-in hazardSprite matches!"
  },
  "abilities": {
    "nitroBoost": true/false (true for road_racer),
    "doubleJump": true/false (true for platformer),
    "mazeKeys": true/false (true when maze has a key/lock mechanic),
    "patrolEnemies": true/false (patrolling foes in tile_maze or platformer),
    "mazeSize": 7 | 9 | 11 | 13 (odd integer for tile_maze; use 7 or 9 for small cozy puzzles),
    "raceDistance": 1200 to 3000 (target meters to finish line for road_racer)
  },
  "player": {
    "shape": "circle" | "ship" | "paddle" | "cube" | "orb",
    "size": 14 to 24,
    "speed": 260 to 480,
    "lives": 1 to 5
  },
  "physics": {
    "gravity": 0 (or 1150 for platformer, 840 for tap_fly),
    "drag": 0.88 to 0.98,
    "bounce": 0.3 to 1.0,
    "speedScale": 0.8 to 1.45
  },
  "spawner": {
    "targetRate": 0.8 to 2.5,
    "hazardRate": 0.8 to 2.6,
    "hazardSpeed": 130 to 340,
    "maxHazards": 4 to 16,
    "pattern": "grid" | "lanes" | "waves" | "rain" | "radial"
  },
  "scoring": {
    "targetPoints": 50 to 250,
    "streakBonus": 15 to 75,
    "winScore": 0 (for tile_maze, road_racer, platformer where reaching Goal/Finish wins) or 1500 to 6000,
    "timeLimitSec": 0
  },
  "controls": {
    "gestureLabel": "2-4 word cue like Swipe or Arrows to Maze, Steer + Nitro Boost, Move & Jump, Drag or Arrows to Fly"
  },
  "audio": {
    "musicProfile": "auto" | "ocean_chill" | "city_synthwave" | "meadow_playful" | "sky_breeze" | "space_cosmic" | "volcano_tribal" | "jungle_percussion" | "desert_mirage" | "retro_chiptune" | "silent",
    "tempoScale": 0.85 to 1.25,
    "sfxIntensity": "subtle" | "arcade" | "punchy"
  },
  "rules": "OPTIONAL array (max 4) of safe declarative When->Do rules: [{id, when:'on_collect'|'on_streak'|'every_n_sec'|'on_near_miss'|'on_damage', threshold:1..30, effect:'freeze_hazards'|'grant_shield'|'speed_surge'|'magnet_pull'|'slow_mo'|'score_burst', durationSec:2..10, cooldownSec:2..20, label:'Short rule banner'}]",
  "powerups": {
    "enabled": true/false,
    "types": ["shield" | "magnet" | "slow_mo" | "freeze" | "speed_surge"],
    "spawnIntervalSec": 5 to 18,
    "durationSec": 3 to 10
  },
  "secondaryEnemy": "OPTIONAL 2nd enemy archetype {enabled:true, name:'Short rival name', sprite:hazardSprite, color:'#RRGGBB', secondaryColor:'#RRGGBB', behavior:'chaser'|'bouncer'|'ambush'|'sniper'|'patrol', speedScale:0.75..1.45, spawnShare:0.15..0.55}"
}

CRITICAL DESIGN RULES:
1. NEVER mix unrelated worlds or mechanics. Build ONE cohesive world.
2. Mechanic selection:
   - Use "tile_maze" for ANY maze, labyrinth, or start-to-goal puzzle (e.g. duck moving from start to its nest -> environment:"meadow", playerSprite:"duck", goalSprite:"nest", mazeSize:7 or 9).
   - Use "road_racer" for ANY 2D car racing / Need for Speed / drift / highway / police chase game (environment:"city" or "desert", playerSprite:"car", hazardSprite:"police" or "car", nitroBoost:true).
   - Use "platformer" for jump-and-run ledge/island games reaching a goal flag (gravity:1150, doubleJump:true).
   - Use "sky_dodge" for side-scrolling flying/swimming dodgers (parrot vs eagles, starfish vs octopus, fish vs sharks, dragon vs fireballs -> hazardMode:"enemies", gravity:0).
   - Use "tap_fly" ONLY for Flappy-Bird pipe/gate flapping.
3. For custom heroes/enemies NOT in the built-in sprite enums (e.g. penguin, fox, whale, jellyfish, gingerbread man), craft a clean recognizable 5-8 part "playerRig" or "hazardRig" with contrasting colors and eyes! When a built-in sprite matches (duck, parrot, starfish, octopus, eagle, shark, car, police, dragon, jet, rocket), leave playerRig/hazardRig omitted so the detailed built-in vector art renders.
4. When the user asks for special twists, freeze/shield/magnet/slow-mo abilities, power-ups, or a second enemy type (chaser, bouncer, ambush, sniper), express them cleanly using "rules", "powerups", and "secondaryEnemy".`;

function extractJsonObject(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('The selected AI model returned malformed JSON. Try again or switch models.');
  }
}

function formatUpstreamError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      const code = parsed.error.code ? ` (${parsed.error.code})` : '';
      return `${parsed.error.message}${code}`;
    }
  } catch {
    // Plain string message
  }
  return raw;
}

function isTransientStatus(err: unknown): boolean {
  const text = err instanceof Error ? err.message : String(err);
  return /\b(429|503|UNAVAILABLE|overloaded|high demand)\b/i.test(text);
}

async function sleep(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function callProviderOnce(
  cfg: AiProviderConfig,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  const apiKey = process.env[cfg.apiKeyEnvVar]?.trim();
  if (!apiKey || apiKey.startsWith('MY_')) {
    throw new Error(
      `${cfg.apiKeyEnvVar} is not configured on the server. Add it in Settings > Secrets or switch provider in Admin AI Settings.`
    );
  }

  if (cfg.provider === 'gemini') {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    const response = await ai.models.generateContent({
      model: cfg.model,
      contents: userMessage,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
      },
    });
    const text = response.text?.trim();
    if (!text) {
      throw new Error('Gemini returned an empty response.');
    }
    return text;
  }

  if (cfg.provider === 'anthropic') {
    const res = await fetch(`${cfg.baseUrl}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 1200,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 180)}`);
    }
    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
    };
    const text = data.content?.find((c) => c.type === 'text')?.text?.trim();
    if (!text) throw new Error('Anthropic returned an empty response.');
    return text;
  }

  const endpoint = `${validateProviderBaseUrl(cfg.baseUrl)}/chat/completions`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
  if (cfg.provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.APP_URL || 'https://gamepad.win';
    headers['X-Title'] = 'GamePad.Win AI Game Builder';
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Provider API error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error('Provider returned an empty completion.');
  }
  return text;
}

async function callProviderWithRetry(
  cfg: AiProviderConfig,
  systemPrompt: string,
  userMessage: string
): Promise<string> {
  const delays = [0, 600, 1200];
  let lastErr: unknown;
  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) await sleep(delays[i]);
    try {
      return await callProviderOnce(cfg, systemPrompt, userMessage);
    } catch (err) {
      lastErr = err;
      if (!isTransientStatus(err) || i === delays.length - 1) {
        throw new Error(formatUpstreamError(err));
      }
    }
  }
  throw new Error(formatUpstreamError(lastErr));
}

function formatWizardBriefPrompt(brief: WizardBrief): string {
  return [
    `Structured 4-Step Game Blueprint:`,
    `- World / Setting: ${brief.worldLabel} (worldId: ${brief.worldId})`,
    `- Chosen Mechanic / Controls: ${brief.mechanic}`,
    `- Hero Character: ${brief.hero}`,
    `- Enemies / Obstacles: ${brief.enemies}`,
    `- Win Goal / Collectibles: ${brief.goal}`,
    `- Special Twist / Feature: ${brief.twist || 'None'}`,
    `- Pacing: ${brief.pacing}, Lives: ${brief.lives}`,
    `Build a cohesive, joyful GameSpecV1 matching EVERY choice above accurately.`,
  ].join('\n');
}

export async function generateGameSpecWithActiveProvider(params: {
  prompt?: string;
  wizardBrief?: WizardBrief | null;
  author: string;
  currentSpec?: GameSpecV1 | null;
}): Promise<{
  spec: GameSpecV1;
  provider: AiProviderId;
  model: string;
  verifiedChecks: string[];
}> {
  const cleanPrompt = (params.prompt ?? '').trim().slice(0, 800);
  const briefText = params.wizardBrief ? formatWizardBriefPrompt(params.wizardBrief) : '';
  const combinedRequest = briefText
    ? cleanPrompt
      ? `${briefText}\n\nExtra creator notes:\n${cleanPrompt}`
      : briefText
    : cleanPrompt;

  if (combinedRequest.length < 3) {
    throw new Error('Describe your game idea or complete the wizard steps first.');
  }

  const userMessage = params.currentSpec
    ? `Update this existing GameSpecV1 based on the user's tweak request. Keep unchanged fields intact when making minor adjustments, BUT if the user's request describes a different hero, enemy, or world, cleanly replace the entire theme, visuals, sprites, and mechanic so there is zero mismatch.\n\nCurrent GameSpecV1:\n${JSON.stringify(
        params.currentSpec
      )}\n\nUser request:\n${combinedRequest}`
    : `Design a completely fresh, cohesive GameSpecV1 from scratch for this game:\n${combinedRequest}`;

  const rawText = await callProviderWithRetry(activeConfig, SYSTEM_PROMPT, userMessage);
  const parsed = extractJsonObject(rawText);
  const normalized = validateAndNormalizeGameSpec(
    {
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
      id: params.currentSpec?.id || generateGameSpecId(),
      author: params.author,
      createdAt: Date.now(),
    },
    params.author
  );

  // Run 50ms deterministic playability verifier ("Zero Broken Games" Gate)
  const verified = verifyAndRepairGameSpec(normalized);

  return {
    spec: verified.spec,
    provider: activeConfig.provider,
    model: activeConfig.model,
    verifiedChecks: verified.checks,
  };
}

const VALID_SUGGEST_MECHANICS: readonly GameSpecMechanic[] = [
  'tile_maze',
  'road_racer',
  'platformer',
  'sky_dodge',
  'dodge_collect',
  'lane_runner',
  'brick_breaker',
  'arena_shooter',
  'tap_fly',
  'target_flick',
];

function sanitizeStringList(raw: unknown, fallback: string[], max = 4): string[] {
  if (!Array.isArray(raw)) return fallback;
  const cleaned = raw
    .filter((v): v is string => typeof v === 'string' && v.trim().length >= 2)
    .map((v) => v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 68))
    .slice(0, max);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export async function suggestWizardOptionsWithActiveProvider(params: {
  worldId: GameSpecEnvironment | 'custom';
  customWorld?: string;
  mechanic?: GameSpecMechanic;
  hero?: string;
}): Promise<WizardAiSuggestions> {
  const baseline = getDeterministicSuggestions({
    worldId: params.worldId,
    customWorld: params.customWorld,
    mechanic: params.mechanic,
  });

  const cfg = getPublicAiConfig();
  if (!cfg.keyConfigured) {
    return baseline;
  }

  const worldDesc =
    params.worldId === 'custom' && params.customWorld?.trim()
      ? params.customWorld.trim().slice(0, 120)
      : baseline.worldSummary;

  const suggestSystem = `You are a creative 2D Arcade Game Designer assisting a progressive step-by-step Game Builder wizard.
Return ONLY valid JSON with NO markdown:
{
  "worldSummary": "Short catchy 4-8 word world hook",
  "recommendedMechanics": ["3 to 4 best-fit mechanics from: tile_maze, road_racer, platformer, sky_dodge, dodge_collect, lane_runner, brick_breaker, arena_shooter, tap_fly, target_flick"],
  "heroes": ["4 imaginative, strictly world-appropriate hero options (2-4 words each)"],
  "enemies": ["4 strictly world-appropriate enemy/obstacle options (2-4 words each)"],
  "goals": ["4 clear win goal or collectible options fitting this world (2-5 words each)"],
  "twists": ["4 fun gameplay twists tailored to the world and selected mechanic (3-7 words each)"]
}
CRITICAL: Every hero, enemy, goal, and twist MUST belong naturally to the user's chosen world (e.g. Ocean -> starfish/submarine/octopus/shark/coral cave, NEVER ducks or parrots; Candy Kingdom -> gingerbread knight/gummy dragon/licorice walls/sugar castle).`;

  const suggestUser = [
    `Selected World: ${worldDesc}`,
    params.mechanic ? `Currently Selected Game Style: ${params.mechanic}` : '',
    params.hero ? `Currently Selected Hero: ${params.hero.slice(0, 48)}` : '',
    `Generate fresh, vivid, strictly world-matched wizard choices.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const raw = await callProviderWithRetry(activeConfig, suggestSystem, suggestUser);
    const parsed = extractJsonObject(raw) as Record<string, unknown>;
    const rawMechs = Array.isArray(parsed.recommendedMechanics)
      ? parsed.recommendedMechanics.filter((m): m is GameSpecMechanic =>
          typeof m === 'string' && (VALID_SUGGEST_MECHANICS as readonly string[]).includes(m)
        )
      : [];

    return {
      worldSummary:
        typeof parsed.worldSummary === 'string' && parsed.worldSummary.trim()
          ? parsed.worldSummary.trim().slice(0, 72)
          : baseline.worldSummary,
      recommendedMechanics:
        rawMechs.length >= 2 ? rawMechs.slice(0, 4) : baseline.recommendedMechanics,
      heroes: sanitizeStringList(parsed.heroes, baseline.heroes, 4),
      enemies: sanitizeStringList(parsed.enemies, baseline.enemies, 4),
      goals: sanitizeStringList(parsed.goals, baseline.goals, 4),
      twists: sanitizeStringList(parsed.twists, baseline.twists, 4),
      source: 'ai',
      provider: activeConfig.provider,
      model: activeConfig.model,
    };
  } catch {
    // Graceful fallback to instant deterministic ontology if upstream LLM is busy
    return baseline;
  }
}

export async function testProviderConnection(draft?: {
  provider?: unknown;
  model?: unknown;
  baseUrl?: unknown;
  apiKeyEnvVar?: unknown;
}): Promise<{
  ok: true;
  provider: AiProviderId;
  model: string;
  latencyMs: number;
}> {
  const cfg =
    draft && typeof draft.provider === 'string' && typeof draft.model === 'string'
      ? resolveValidatedConfig({
          provider: draft.provider,
          model: draft.model,
          baseUrl: draft.baseUrl,
          apiKeyEnvVar: draft.apiKeyEnvVar,
        })
      : activeConfig;

  const started = Date.now();
  const raw = await callProviderWithRetry(
    cfg,
    'Return ONLY a compact JSON object {"ok":true}.',
    'Ping test. Reply with {"ok":true}.'
  );
  extractJsonObject(raw);

  return {
    ok: true,
    provider: cfg.provider,
    model: cfg.model,
    latencyMs: Math.max(1, Date.now() - started),
  };
}
