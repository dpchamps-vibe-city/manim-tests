import type { InteractiveTeachingPlan } from '../types/lesson';

export interface AudioState {
  voicePlaying: boolean;
  promptPlaying: boolean;
  voiceCurrentTime: number;
  voiceDuration: number;
  playbackRate: number;
  musicEnabled: boolean;
}

type Listener = (state: AudioState) => void;

/**
 * Minimal, restrained audio controller:
 * - Narrator voice (Pocket TTS — Paul) for section narration and spoken check-in questions.
 * - Optional whisper-quiet solo-piano ambient (ACE Music V1 Flash), OFF by default.
 */
export class AudioDirector {
  private voiceAudio: HTMLAudioElement;
  private promptAudio: HTMLAudioElement;
  private musicAudio: HTMLAudioElement;
  private baseVolume: number;
  private duckedVolume: number;
  private musicEnabled: boolean;
  private fadeTimer: number | null = null;
  private listeners = new Set<Listener>();

  constructor(plan: InteractiveTeachingPlan) {
    this.baseVolume = plan.audio.underscore.baseVolume;
    this.duckedVolume = plan.audio.underscore.duckedVolume;
    this.musicEnabled = Boolean(plan.audio.underscore.defaultEnabled);

    this.voiceAudio = new Audio();
    this.voiceAudio.preload = 'auto';

    this.promptAudio = new Audio();
    this.promptAudio.preload = 'none';

    this.musicAudio = new Audio(plan.audio.underscore.src);
    this.musicAudio.loop = true;
    this.musicAudio.preload = 'none';
    this.musicAudio.volume = 0;

    const syncMusic = () => {
      const speaking = this.isSpeaking();
      if (this.musicEnabled && speaking && this.musicAudio.paused) {
        void this.musicAudio.play().catch(() => {});
      }
      if (this.musicEnabled) {
        this.fadeMusicTo(speaking ? this.duckedVolume : this.baseVolume);
      }
      this.emit();
    };

    this.voiceAudio.addEventListener('play', () => {
      this.promptAudio.pause();
      syncMusic();
    });
    this.voiceAudio.addEventListener('pause', syncMusic);
    this.voiceAudio.addEventListener('ended', syncMusic);
    this.voiceAudio.addEventListener('timeupdate', () => this.emit());
    this.voiceAudio.addEventListener('loadedmetadata', () => this.emit());

    this.promptAudio.addEventListener('play', syncMusic);
    this.promptAudio.addEventListener('pause', syncMusic);
    this.promptAudio.addEventListener('ended', syncMusic);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  getState(): AudioState {
    const voicePlaying = !this.voiceAudio.paused && !this.voiceAudio.ended;
    const promptPlaying = !this.promptAudio.paused && !this.promptAudio.ended;
    return {
      voicePlaying,
      promptPlaying,
      voiceCurrentTime: this.voiceAudio.currentTime || 0,
      voiceDuration: Number.isFinite(this.voiceAudio.duration) ? this.voiceAudio.duration : 0,
      playbackRate: this.voiceAudio.playbackRate,
      musicEnabled: this.musicEnabled,
    };
  }

  loadBeatNarration(src: string) {
    const rate = this.voiceAudio.playbackRate;
    this.voiceAudio.pause();
    this.promptAudio.pause();
    this.voiceAudio.src = src;
    this.voiceAudio.currentTime = 0;
    this.voiceAudio.playbackRate = rate;
    this.emit();
  }

  async toggleVoice(): Promise<boolean> {
    if (this.voiceAudio.paused || this.voiceAudio.ended) {
      this.promptAudio.pause();
      if (this.voiceAudio.ended) this.voiceAudio.currentTime = 0;
      try {
        await this.voiceAudio.play();
      } catch {
        // Handled cleanly if blocked.
      }
      this.emit();
      return !this.voiceAudio.paused;
    }
    this.voiceAudio.pause();
    this.emit();
    return false;
  }

  async togglePromptAudio(src: string): Promise<void> {
    this.voiceAudio.pause();
    const isSame = this.promptAudio.src.endsWith(src);
    if (isSame && !this.promptAudio.paused && !this.promptAudio.ended) {
      this.promptAudio.pause();
      this.emit();
      return;
    }
    this.promptAudio.src = src;
    this.promptAudio.currentTime = 0;
    this.promptAudio.playbackRate = this.voiceAudio.playbackRate;
    try {
      await this.promptAudio.play();
    } catch {
      // Ignore autoplay errors.
    }
    this.emit();
  }

  seekVoice(seconds: number) {
    if (Number.isFinite(this.voiceAudio.duration)) {
      this.voiceAudio.currentTime = Math.max(0, Math.min(seconds, this.voiceAudio.duration));
      this.emit();
    }
  }

  cyclePlaybackRate(): number {
    const rates = [1, 1.15, 1.25, 0.85];
    const next = rates[(rates.indexOf(this.voiceAudio.playbackRate) + 1) % rates.length];
    this.voiceAudio.playbackRate = next;
    this.promptAudio.playbackRate = next;
    this.emit();
    return next;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      const target = this.isSpeaking() ? this.duckedVolume : this.baseVolume;
      if (this.musicAudio.paused) {
        this.musicAudio.volume = 0;
        void this.musicAudio.play().catch(() => {});
      }
      this.fadeMusicTo(target, 600);
    } else {
      this.fadeMusicTo(0, 320, () => {
        if (!this.musicEnabled) this.musicAudio.pause();
      });
    }
    this.emit();
  }

  destroy() {
    if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
    this.voiceAudio.pause();
    this.promptAudio.pause();
    this.musicAudio.pause();
    this.listeners.clear();
  }

  private isSpeaking(): boolean {
    const v = !this.voiceAudio.paused && !this.voiceAudio.ended;
    const p = !this.promptAudio.paused && !this.promptAudio.ended;
    return v || p;
  }

  private fadeMusicTo(target: number, durationMs = 500, onDone?: () => void) {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const start = this.musicAudio.volume;
    const delta = target - start;
    if (Math.abs(delta) < 0.003) {
      this.musicAudio.volume = target;
      onDone?.();
      return;
    }
    const steps = 16;
    const interval = Math.max(16, Math.round(durationMs / steps));
    let step = 0;
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      this.musicAudio.volume = Math.max(0, Math.min(1, start + (delta * step) / steps));
      if (step >= steps) {
        if (this.fadeTimer !== null) window.clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        this.musicAudio.volume = target;
        onDone?.();
      }
    }, interval);
  }

  private emit() {
    const state = this.getState();
    for (const listener of this.listeners) {
      listener(state);
    }
  }
}
