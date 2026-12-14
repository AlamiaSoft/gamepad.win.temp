/**
 * Local AI Studio preview shim for `apps/web/src/services/score-reporter.ts`.
 * Applies star-scaled arcade coin rewards (`[10, 15, 25, 35, 50]`) and daily cap tracking
 * locally in AI Studio preview while matching production's exact TypeScript contract.
 */

import { grantArcadeCoins, loadProgress } from '../arcade-suite/game/storage';

export interface ReportGameScoreInput {
  gameId: string;
  rawScore: number;
  durationSeconds?: number;
  won?: boolean;
  mode?: 'daily' | 'arcade' | 'duel';
  challengeDate?: string;
  isRanked?: boolean;
  showToastFallback?: boolean;
  metadata?: Record<string, unknown>;
}

export interface CanonicalScoreEvaluation {
  stars: number;
  coinsEarned: number;
  coinCapReached: boolean;
  dailyRewardCap: number;
}

export interface ReportGameScoreOutcome {
  persisted: boolean;
  coinsAwarded: number;
  coinCapReached?: boolean;
  dailyRewardCap?: number;
  rewardedRunsToday?: number;
  evaluation: CanonicalScoreEvaluation;
}

const DAILY_REWARD_CAP = 5;
const STAR_COIN_LADDER = [10, 15, 25, 35, 50] as const;
const DAILY_RUNS_KEY = 'gamepad_preview_rewarded_runs';

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getRewardedRunsToday(): number {
  if (typeof localStorage === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(DAILY_RUNS_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { date?: string; count?: number };
    return parsed.date === getTodayKey() && typeof parsed.count === 'number' ? parsed.count : 0;
  } catch {
    return 0;
  }
}

function incrementRewardedRunsToday(): number {
  const next = getRewardedRunsToday() + 1;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(
        DAILY_RUNS_KEY,
        JSON.stringify({ date: getTodayKey(), count: next })
      );
    } catch {
      /* ignore */
    }
  }
  return next;
}

function computeStars(rawScore: number, won?: boolean): number {
  if (rawScore >= 2500) return 5;
  if (rawScore >= 1400) return 4;
  if (rawScore >= 700 || won) return 3;
  if (rawScore >= 250) return 2;
  return 1;
}

export async function startTrackedGameRun(
  gameSlug: string,
  mode: 'daily' | 'arcade' | 'duel'
): Promise<{ runToken: string | null }> {
  void gameSlug;
  void mode;
  return { runToken: `preview_${Date.now().toString(36)}` };
}

export function previewGameScore(input: ReportGameScoreInput): CanonicalScoreEvaluation {
  const stars = computeStars(input.rawScore, input.won);
  const runsToday = getRewardedRunsToday();
  const capReached = runsToday >= DAILY_REWARD_CAP;
  const baseCoins = STAR_COIN_LADDER[Math.min(STAR_COIN_LADDER.length - 1, Math.max(0, stars - 1))];
  return {
    stars,
    coinsEarned: capReached ? 0 : baseCoins,
    coinCapReached: capReached,
    dailyRewardCap: DAILY_REWARD_CAP,
  };
}

export async function reportGameScore(
  input: ReportGameScoreInput
): Promise<ReportGameScoreOutcome> {
  const evaluation = previewGameScore(input);
  let rewardedRunsToday = getRewardedRunsToday();
  let coinsAwarded = 0;

  if (!evaluation.coinCapReached && evaluation.coinsEarned > 0) {
    coinsAwarded = evaluation.coinsEarned;
    rewardedRunsToday = incrementRewardedRunsToday();
    const updated = grantArcadeCoins(coinsAwarded);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gamepad-wallet-updated', {
          detail: { balance: updated.arcadeCoins },
        })
      );
    }
  } else {
    void loadProgress();
  }

  return {
    persisted: true,
    coinsAwarded,
    coinCapReached: evaluation.coinCapReached,
    dailyRewardCap: DAILY_REWARD_CAP,
    rewardedRunsToday,
    evaluation,
  };
}
