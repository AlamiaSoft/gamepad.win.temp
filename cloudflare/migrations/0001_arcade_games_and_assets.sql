-- Migration 0001: GamePad.Win Creator Studio — Cloudflare D1 Schema
-- Tables: arcade_games, arcade_game_versions, arcade_assets
-- Run locally:  npx wrangler d1 migrations apply <DB_NAME> --local
-- Run remotely: npx wrangler d1 migrations apply <DB_NAME> --remote

CREATE TABLE IF NOT EXISTS arcade_games (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author_name TEXT NOT NULL DEFAULT 'Player',
  mechanic TEXT NOT NULL,
  environment TEXT NOT NULL,
  template_kind TEXT NOT NULL DEFAULT 'user' CHECK (template_kind IN ('user', 'community', 'system')),
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'unlisted')),
  schema_version INTEGER NOT NULL DEFAULT 2,
  spec_json TEXT NOT NULL,
  parent_game_id TEXT REFERENCES arcade_games(id) ON DELETE SET NULL,
  play_count INTEGER NOT NULL DEFAULT 0,
  remix_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_arcade_games_kind_updated
  ON arcade_games (template_kind, visibility, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_arcade_games_mechanic
  ON arcade_games (mechanic, updated_at DESC);

CREATE TABLE IF NOT EXISTS arcade_game_versions (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL REFERENCES arcade_games(id) ON DELETE CASCADE,
  version_num INTEGER NOT NULL,
  spec_json TEXT NOT NULL,
  prompt_summary TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  UNIQUE (game_id, version_num)
);

CREATE INDEX IF NOT EXISTS idx_arcade_game_versions_game
  ON arcade_game_versions (game_id, version_num DESC);

CREATE TABLE IF NOT EXISTS arcade_assets (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('world', 'actor', 'audio', 'rule')),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  author_name TEXT NOT NULL DEFAULT 'Player',
  template_kind TEXT NOT NULL DEFAULT 'user' CHECK (template_kind IN ('user', 'community', 'system')),
  payload_json TEXT NOT NULL,
  parent_asset_id TEXT REFERENCES arcade_assets(id) ON DELETE SET NULL,
  usage_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_arcade_assets_type_kind
  ON arcade_assets (asset_type, template_kind, updated_at DESC);
