import {
  AUDIO_SETTINGS_EVENT,
  createEarSafeMasterBus,
  getMasterVolume,
  type EarSafeMasterBus,
} from '@crickiq/game-engine';
import { orbitStudioAudio } from './orbitAudio';
import { worldAudioEngine } from './worldAudioEngine';
import type { GameSpecAudioConfig, GameSpecEnvironment, GameSpecMechanic } from './gameSpec';

const PENTATONIC_FREQS = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
const PLATFORM_MUTE_STORAGE_KEY = 'gpad_sound_muted';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterBus: EarSafeMasterBus | null = null;
  private muted = false;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = localStorage.getItem(PLATFORM_MUTE_STORAGE_KEY) === 'true';
      } catch {
        this.muted = false;
      }

      window.addEventListener(AUDIO_SETTINGS_EVENT, (ev: Event) => {
        const detail = (ev as CustomEvent<{ audience?: string; muted?: boolean }>).detail;
        if (detail && typeof detail.muted === 'boolean' && detail.audience !== 'kids') {
          this.muted = detail.muted;
        } else {
          try {
            const rawMute = localStorage.getItem(PLATFORM_MUTE_STORAGE_KEY);
            if (rawMute !== null) {
              this.muted = rawMute === 'true';
            }
          } catch {
            /* ignore */
          }
        }
        this.syncBusGain();
      });
    }
  }

  private syncBusGain(): void {
    if (this.masterBus) {
      this.masterBus.setGain(this.muted ? 0 : getMasterVolume());
    }
    orbitStudioAudio.syncMuteState(this.isMuted());
    worldAudioEngine.syncMuteState(this.isMuted());
  }

  private getOutput(): AudioNode {
    if (this.masterBus) return this.masterBus.input;
    return this.ctx!.destination;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(PLATFORM_MUTE_STORAGE_KEY, String(muted));
      } catch {
        /* ignore */
      }
      window.dispatchEvent(
        new CustomEvent(AUDIO_SETTINGS_EVENT, { detail: { audience: 'adult', muted } })
      );
    }
    this.syncBusGain();
  }

  isMuted(): boolean {
    return this.muted || getMasterVolume() <= 0.001;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterBus = createEarSafeMasterBus(this.ctx, this.muted ? 0 : getMasterVolume());
      }
    }
    this.syncBusGain();
    if (this.ctx && this.masterBus) {
      orbitStudioAudio.bindContext(this.ctx, this.masterBus.input, () => this.isMuted());
      worldAudioEngine.bindContext(this.ctx, this.masterBus.input, () => this.isMuted());
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  configureWorldAudio(
    env: GameSpecEnvironment,
    mechanic: GameSpecMechanic,
    audioCfg?: GameSpecAudioConfig
  ) {
    worldAudioEngine.configure(env, mechanic, audioCfg);
  }

  startWorldMusic(intensity = 1) {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.startMusic(intensity);
  }

  setWorldMusicIntensity(intensity: number) {
    worldAudioEngine.setIntensity(intensity);
  }

  pauseWorldMusic() {
    worldAudioEngine.pauseMusic();
  }

  resumeWorldMusic() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.resumeMusic();
  }

  stopWorldMusic() {
    worldAudioEngine.stopMusic();
  }

  isWorldMusicPlaying(): boolean {
    return worldAudioEngine.isMusicPlaying();
  }

  playWorldStep() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playStep();
  }

  playWorldJump(doubleJump = false) {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playJump(doubleJump);
  }

  playWorldFlap() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playFlap();
  }

  playWorldNitro() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playNitroBurst();
  }

  playWorldCollect(streak = 1) {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playCollect(streak);
  }

  playWorldKey() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playKeyPickup();
  }

  playWorldStomp() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playStomp();
  }

  playWorldBounce() {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playBounce();
  }

  playWorldDamage(fatal = false) {
    if (this.isMuted()) {
      if (fatal) worldAudioEngine.stopMusic();
      return;
    }
    this.unlock();
    worldAudioEngine.playDamage(fatal);
  }

  playWorldStageClear(isFinalVictory = false) {
    if (this.isMuted()) return;
    this.unlock();
    worldAudioEngine.playStageClear(isFinalVictory);
  }

  startOrbitMusic(streak = 1) {
    if (this.isMuted()) return;
    this.unlock();
    orbitStudioAudio.startMusic(streak);
  }

  setOrbitMusicIntensity(streak: number) {
    orbitStudioAudio.setIntensity(streak);
  }

  pauseOrbitMusic() {
    orbitStudioAudio.pauseMusic();
  }

  resumeOrbitMusic() {
    if (this.isMuted()) return;
    this.unlock();
    orbitStudioAudio.resumeMusic();
  }

  stopOrbitMusic() {
    orbitStudioAudio.stopMusic();
  }

  playLaunch(boosted = false) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;
    orbitStudioAudio.playLaunch(boosted);
  }

  playSnap(perfect: boolean, streak: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;
    orbitStudioAudio.playSnap(perfect, streak);
  }

  playGraze() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;
    orbitStudioAudio.playGraze();
  }

  playTick() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(860, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playCrash() {
    if (this.isMuted()) {
      orbitStudioAudio.stopMusic();
      return;
    }
    this.unlock();
    if (!this.ctx) return;
    orbitStudioAudio.playCrash();
  }

  playHordeShot() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playHordePop(isBoss = false) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBoss ? 220 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(isBoss ? 70 : 160, now + (isBoss ? 0.25 : 0.08));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isBoss ? 0.16 : 0.065, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isBoss ? 0.26 : 0.085));
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + (isBoss ? 0.28 : 0.09));
  }

  playHordePickup() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playHordeLevelUp() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  playHordeDamage() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playDuelWin() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;
    orbitStudioAudio.playDuelWin();
  }

  playSignalRotate() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.035);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.05);
  }

  playSignalReceiverLit() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playSignalSolved() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  playStackSlice(floor: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const base = 180 + Math.min(260, floor * 6);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playStackPerfect(streak: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const noteIndex = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, streak - 1));
    const freq = PENTATONIC_FREQS[noteIndex];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playStackCrush() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [261.63, 392.0, 523.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  playMergeDrop() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.06);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playMergeFuse(tier: number, chain: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const noteIndex = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, tier + chain - 1));
    const freq = PENTATONIC_FREQS[noteIndex];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playSliceSwipe(blade: 'chef' | 'katana' | 'laser' | 'wheel' = 'chef') {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';

    if (blade === 'laser') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(360, now + 0.12);
      filter.frequency.setValueAtTime(1900, now);
    } else if (blade === 'katana') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.095);
      filter.frequency.setValueAtTime(2400, now);
    } else if (blade === 'wheel') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.09);
      filter.frequency.setValueAtTime(1100, now);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.085);
      filter.frequency.setValueAtTime(1600, now);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playSliceResult(grade: 'perfect' | 'sharp' | 'close' | 'miss', streak: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (grade === 'miss') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.22);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    const noteIdx = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, streak - 1));
    const base = PENTATONIC_FREQS[noteIdx];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = grade === 'perfect' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base, now);
    if (grade === 'perfect') {
      osc.frequency.setValueAtTime(base * 1.25, now + 0.07);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(grade === 'perfect' ? 0.16 : 0.1, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (grade === 'perfect' ? 0.34 : 0.19));

    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.35);
  }

  playFlipGravity(goingUp: boolean) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(goingUp ? 280 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(goingUp ? 620 : 210, now + 0.085);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playFlipCoin() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(1174.66, now + 0.04);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playGolfPutt(powerRatio = 0.6) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + powerRatio * 140, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08 + powerRatio * 0.08, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playGolfBounce() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.06);
  }

  playGolfSink(isAce: boolean) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = isAce ? [523.25, 659.25, 783.99, 1046.5] : [440, 587.33, 880];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.05;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.25);
    });
  }

  playGridLockStep(pathLength: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const idx = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, (pathLength - 1) % PENTATONIC_FREQS.length));
    const freq = PENTATONIC_FREQS[idx] * (pathLength > 10 ? 1.25 : 1);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.92, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.045);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playGridLockBacktrack() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.07);
  }

  playGridLockCheckpoint(checkpointIndex: number) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const base = 440 * Math.pow(1.06, Math.min(8, Math.max(0, checkpointIndex - 1)));
    [base, base * 1.25, base * 1.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.032;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.095, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  playGridLockBlocked() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(102, now + 0.11);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.125);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playGridLockHint() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(990, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.065, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playGridLockStall() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [330, 261.63].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.07, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.18);
    });
  }

  playGridLockWin() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, idx) => {
      if (!this.ctx) return;
      const start = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  playHellfireRev(boosted = false) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    sub.type = 'triangle';
    const startFreq = boosted ? 78 : 58;
    const peakFreq = boosted ? 172 : 118;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(peakFreq, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 1.15, now + 0.28);

    sub.frequency.setValueAtTime(startFreq * 0.5, now);
    sub.frequency.exponentialRampToValueAtTime(peakFreq * 0.5, now + 0.14);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(boosted ? 680 : 420, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(boosted ? 0.14 : 0.1, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.31);
    sub.stop(now + 0.31);
  }

  playHellfireChain() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Fiery metallic whip crack
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1280, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.Q.setValueAtTime(1.8, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.14);

    // Metallic chain clink overtone
    const clink = this.ctx.createOscillator();
    const cGain = this.ctx.createGain();
    clink.type = 'triangle';
    clink.frequency.setValueAtTime(2150, now + 0.02);
    clink.frequency.exponentialRampToValueAtTime(1420, now + 0.09);
    cGain.gain.setValueAtTime(0.001, now + 0.02);
    cGain.gain.linearRampToValueAtTime(0.055, now + 0.026);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    clink.connect(cGain);
    cGain.connect(this.getOutput());
    clink.start(now + 0.02);
    clink.stop(now + 0.11);
  }

  playHellfireSmash(isGlass = false) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = isGlass ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(isGlass ? 1560 : 260, now);
    osc.frequency.exponentialRampToValueAtTime(isGlass ? 620 : 68, now + (isGlass ? 0.12 : 0.16));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isGlass ? 0.1 : 0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGlass ? 0.14 : 0.18));
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playHellfireStunt(combo = 1) {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const idx = Math.min(PENTATONIC_FREQS.length - 1, Math.max(0, combo - 1));
    const base = PENTATONIC_FREQS[idx];
    [base, base * 1.25, base * 1.5].forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + i * 0.036;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  playHellfirePenance() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Sub-bass cinematic drop
    const bass = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(140, now);
    bass.frequency.exponentialRampToValueAtTime(42, now + 0.42);
    bGain.gain.setValueAtTime(0.001, now);
    bGain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    bass.connect(bGain);
    bGain.connect(this.getOutput());
    bass.start(now);
    bass.stop(now + 0.48);

    // Hellfire harmonic chord burst
    [293.66, 440, 587.33, 880].forEach((freq, i) => {
      if (!this.ctx) return;
      const start = now + 0.08 + i * 0.035;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  playHellfireCrash() {
    if (this.isMuted()) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.36);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.getOutput());
    osc.start(now);
    osc.stop(now + 0.4);
  }
}

export const soundEngine = new SoundEngine();
