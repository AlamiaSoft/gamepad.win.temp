/**
 * Local AI Studio preview shim for `apps/web/src/services/platform-entitlements.ts`.
 * Mirrors the exact async/sync contract expected by `src/arcade-suite/` so
 * `src/arcade-suite/` drops straight into `apps/web/src/arcade-suite/` with zero edits.
 */

import {
  AD_FREE_PASS_PRICE,
  COSMETIC_CATALOG,
  REWARDED_SHOP_COINS,
} from '../arcade-suite/game/cosmetics';
import {
  grantArcadeCoins,
  loadProgress,
  spendArcadeCoins,
  unlockAdFreePass,
  unlockAndEquipCosmetic,
} from '../arcade-suite/game/storage';

export type PlatformPassId = 'coin_booster' | 'creator_pass' | 'ad_free' | 'vip_all_access';
export type EntitlementTier = 'guest' | 'free_signed_in' | 'creator_pro';

export const AD_FREE_CREATOR_PASS_PRICE = AD_FREE_PASS_PRICE;
export const GUEST_DAILY_DUEL_SHARE_LIMIT = 1;
export const FREE_SIGNED_IN_UGC_LIMIT = 2;

const PASS_PRICES: Record<PlatformPassId, number> = {
  coin_booster: 300,
  creator_pass: 400,
  ad_free: AD_FREE_PASS_PRICE,
  vip_all_access: 900,
};

function notifyShopUpdated(): void {
  if (typeof window === 'undefined') return;
  const progress = loadProgress();
  window.dispatchEvent(
    new CustomEvent('gamepad-wallet-updated', { detail: { balance: progress.arcadeCoins } })
  );
  window.dispatchEvent(new CustomEvent('gamepad-shop-updated'));
}

export async function spendPlatformCoinsAsync(opts: {
  amount: number;
  reason: string;
  referenceId?: string;
}): Promise<{ ok: boolean; balance: number; error?: string }> {
  void opts.reason;
  void opts.referenceId;
  const res = spendArcadeCoins(opts.amount);
  if (res.ok) notifyShopUpdated();
  return {
    ok: res.ok,
    balance: res.progress.arcadeCoins,
    ...(res.ok ? {} : { error: 'INSUFFICIENT_COINS' }),
  };
}

export async function claimRewardedCoinDropAsync(): Promise<{
  ok: boolean;
  balance: number;
  awarded: number;
}> {
  const progress = grantArcadeCoins(REWARDED_SHOP_COINS);
  notifyShopUpdated();
  return { ok: true, balance: progress.arcadeCoins, awarded: REWARDED_SHOP_COINS };
}

export async function buyOrEquipCosmeticAsync(
  itemId: string
): Promise<{ ok: boolean; balance: number; error?: string }> {
  const item = COSMETIC_CATALOG.find((c) => c.id === itemId);
  if (!item) {
    return { ok: false, balance: loadProgress().arcadeCoins, error: 'UNKNOWN_ITEM' };
  }
  const res = unlockAndEquipCosmetic(item.game, item.id, item.price);
  if (res.ok) notifyShopUpdated();
  return {
    ok: res.ok,
    balance: res.progress.arcadeCoins,
    ...(res.ok ? {} : { error: 'INSUFFICIENT_COINS' }),
  };
}

export async function purchasePlatformPassAsync(
  passId: PlatformPassId
): Promise<{ ok: boolean; balance: number; error?: string }> {
  const price = PASS_PRICES[passId] ?? AD_FREE_PASS_PRICE;
  if (passId === 'ad_free' || passId === 'vip_all_access') {
    const res = unlockAdFreePass(price);
    if (res.ok) notifyShopUpdated();
    return {
      ok: res.ok,
      balance: res.progress.arcadeCoins,
      ...(res.ok ? {} : { error: 'INSUFFICIENT_COINS' }),
    };
  }
  const res = spendArcadeCoins(price);
  if (res.ok) notifyShopUpdated();
  return {
    ok: res.ok,
    balance: res.progress.arcadeCoins,
    ...(res.ok ? {} : { error: 'INSUFFICIENT_COINS' }),
  };
}

export function checkDuelShareEntitlement(): {
  allowed: boolean;
  tier: EntitlementTier;
  remainingToday: number | 'unlimited';
} {
  // Local AI Studio preview keeps sharing unrestricted for QA;
  // production `apps/web/src/services/platform-entitlements.ts` enforces guest daily caps.
  return {
    allowed: true,
    tier: 'free_signed_in',
    remainingToday: 'unlimited',
  };
}

export function recordDuelShareUsed(): void {
  // No-op in local preview; production tracks per-day guest duel share quota.
}

export function checkCustomUgcEntitlement(currentSavedCount: number): {
  allowed: boolean;
  tier: EntitlementTier;
  remainingSlots: number | 'unlimited';
  upgradeReason?: 'sign_in' | 'upgrade_pass';
} {
  void currentSavedCount;
  // Local AI Studio preview allows unlimited local creations for testing;
  // production enforces FREE_SIGNED_IN_UGC_LIMIT & Creator Pass entitlements.
  return {
    allowed: true,
    tier: 'creator_pro',
    remainingSlots: 'unlimited',
  };
}
