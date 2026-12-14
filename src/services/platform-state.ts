/**
 * Local AI Studio preview shim for `apps/web/src/services/platform-state.ts`.
 * In production, `apps/web/src/services/platform-state.ts` handles Google Sign-In
 * and session hydration against Cloudflare Workers + D1.
 */

export function isGoogleSignedIn(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return Boolean(localStorage.getItem('crickiq_google_sub'));
}

export function triggerPlatformGoogleSignIn(): void {
  if (typeof window === 'undefined') return;
  try {
    if (!localStorage.getItem('crickiq_google_sub')) {
      localStorage.setItem('crickiq_google_sub', 'preview_local_player');
    }
    window.dispatchEvent(new CustomEvent('gamepad-session-updated'));
  } catch {
    // Ignore storage quota issues in sandboxed preview
  }
}
