import { TRACK_SOURCES, type MusicTrack } from './music.svelte';
import { getEffectsVolume, getMusicVolume, setEffectsVolume, setMusicVolume } from './settings';

export interface AudioLike {
  currentTime: number;
  volume?: number;
  loop?: boolean;
  play(): unknown;
  pause(): void;
}

export const SOUND_ON_IMG = 'img/soundOn.png';
export const SOUND_OFF_IMG = 'img/soundOff.png';

export const DEFAULT_MOVE_SOUND = 'sfx/move.wav';
export const DEFAULT_ATTACK_SOUND = 'sfx/attack.wav';

export type SoundEvent = 'move' | 'attack' | 'destroyed' | 'heal' | 'stun' | 'shield' | 'explosion';

/** Default clip per event, relative to public/. A robot type can override each one. */
export const DEFAULT_SOUNDS: Record<SoundEvent, string> = {
  move: DEFAULT_MOVE_SOUND,
  attack: DEFAULT_ATTACK_SOUND,
  destroyed: 'sfx/destroyed.wav',
  heal: 'sfx/heal.wav',
  stun: 'sfx/stun.wav',
  shield: 'sfx/shield.wav',
  explosion: 'sfx/explosion.wav',
};

/** Port of SoundController. The audio element is created on the first toggle. */
export class Sound {
  playing = $state(false);
  effectsOn = $state(false);
  musicVolume = $state(getMusicVolume());
  effectsVolume = $state(getEffectsVolume());
  private audio?: AudioLike;
  private track: MusicTrack = 'menu';

  constructor(
    private createAudio: (src: string) => AudioLike,
    private createEffect: (src: string) => AudioLike = () => ({ currentTime: 0, play() {}, pause() {} }),
  ) {}

  toggleEffects(): void {
    this.effectsOn = !this.effectsOn;
  }

  setMusicVolume(value: number): void {
    setMusicVolume(value);
    this.musicVolume = getMusicVolume();
    if (this.audio) this.audio.volume = this.musicVolume;
  }

  setEffectsVolume(value: number): void {
    setEffectsVolume(value);
    this.effectsVolume = getEffectsVolume();
  }

  /** Plays the named event on a fresh audio element so overlapping plays work. `override` replaces the default clip. No-op while effects are off. */
  play(event: SoundEvent, override?: string): void {
    this.playEffect(override ?? DEFAULT_SOUNDS[event]);
  }

  playMove(src?: string): void {
    this.play('move', src);
  }

  playAttack(src?: string): void {
    this.play('attack', src);
  }

  private playEffect(src: string): void {
    if (!this.effectsOn) return;
    try {
      const effect = this.createEffect(src);
      effect.volume = this.effectsVolume;
      Promise.resolve(effect.play()).catch(() => undefined);
    } catch {
      // Playback can be blocked or unsupported; sound effects are optional.
    }
  }

  /** Legacy naming: the "sound on" image is shown while the music is stopped. */
  get icon(): string {
    return this.playing ? SOUND_OFF_IMG : SOUND_ON_IMG;
  }

  /** Switches the music track. Does nothing when the track is unchanged, so the music keeps playing without a restart. */
  setTrack(track: MusicTrack): void {
    if (track === this.track) return;
    this.track = track;
    if (!this.audio) return;
    this.audio.pause();
    this.audio.currentTime = 0;
    this.audio = undefined;
    if (this.playing) this.startAudio();
  }

  private startAudio(): void {
    this.audio = this.createAudio(TRACK_SOURCES[this.track]);
    this.audio.volume = this.musicVolume;
    this.audio.loop = this.track !== 'menu';
    void this.audio.play();
  }

  toggle(): void {
    this.playing = !this.playing;
    if (this.playing) {
      if (this.audio) {
        this.audio.volume = this.musicVolume;
        void this.audio.play();
      } else {
        this.startAudio();
      }
    } else if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
  }
}
