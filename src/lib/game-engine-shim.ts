/**
 * Local AI Studio preview shim for `@crickiq/game-engine` audio bus exports.
 * Mirrors `packages/game-engine/src/juice/audio.ts` from AlamiaSoft/crickame.com@main
 * so `src/arcade-suite/game/audio.ts` and `orbitAudio.ts` run identically to production.
 */

export const MASTER_VOLUME_STORAGE_KEY = 'gpad_master_volume';
export const AUDIO_SETTINGS_EVENT = 'gamepad-audio-settings-changed';

let cachedMasterVolume: number | null = null;

export function getMasterVolume(): number {
  if (cachedMasterVolume !== null) return cachedMasterVolume;
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(MASTER_VOLUME_STORAGE_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (!Number.isNaN(parsed)) {
          cachedMasterVolume = Math.max(0, Math.min(1, parsed));
          return cachedMasterVolume;
        }
      }
    } catch {
      /* ignore */
    }
  }
  cachedMasterVolume = 0.85;
  return cachedMasterVolume;
}

export function setMasterVolume(vol: number): number {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.85));
  cachedMasterVolume = clamped;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(MASTER_VOLUME_STORAGE_KEY, clamped.toFixed(2));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(
      new CustomEvent(AUDIO_SETTINGS_EVENT, { detail: { masterVolume: clamped } })
    );
  }
  return clamped;
}

export interface EarSafeMasterBus {
  input: GainNode;
  masterGain: GainNode;
  setGain: (gainValue: number) => void;
}

/**
 * Canonical GAMEPAD Ear-Safe Mobile Mastering Chain:
 * Input (+4.3 dB makeup drive) -> HPF (55Hz) -> Low-Shelf (+2.5dB @ 140Hz) ->
 * Presence (+3.5dB @ 2.4kHz) -> Ear-Care LPF (9.6kHz) -> Limiter Compressor -> Master Gain
 */
export function createEarSafeMasterBus(
  ctx: AudioContext,
  initialGain: number
): EarSafeMasterBus {
  const input = ctx.createGain();
  input.gain.value = 1.65;

  const masterGain = ctx.createGain();
  masterGain.gain.value = Math.max(0, Math.min(1.25, initialGain));

  try {
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 55;
    hpf.Q.value = 0.7;

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 140;
    lowShelf.gain.value = 2.5;

    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 2400;
    presence.Q.value = 0.9;
    presence.gain.value = 3.5;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 9600;
    lpf.Q.value = 0.7;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 10;
    comp.ratio.value = 6;
    comp.attack.value = 0.002;
    comp.release.value = 0.12;

    input.connect(hpf);
    hpf.connect(lowShelf);
    lowShelf.connect(presence);
    presence.connect(lpf);
    lpf.connect(comp);
    comp.connect(masterGain);
    masterGain.connect(ctx.destination);
  } catch {
    input.connect(masterGain);
    masterGain.connect(ctx.destination);
  }

  return {
    input,
    masterGain,
    setGain: (g: number) => {
      const safe = Math.max(0, Math.min(1.25, g));
      try {
        masterGain.gain.setTargetAtTime(safe, ctx.currentTime, 0.015);
      } catch {
        masterGain.gain.value = safe;
      }
    },
  };
}

export * from './prng';
export * from './creator-studio';

