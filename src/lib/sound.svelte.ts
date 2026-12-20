export interface AudioLike {
  currentTime: number;
  play(): unknown;
  pause(): void;
}

export const SOUND_ON_IMG = 'img/soundOn.png';
export const SOUND_OFF_IMG = 'img/soundOff.png';

export const DEFAULT_MOVE_SOUND = 'sfx/move.wav';
export const DEFAULT_ATTACK_SOUND = 'sfx/attack.wav';

/** Port of SoundController. The audio element is created on the first toggle. */
export class Sound {
  playing = $state(false);
  effectsOn = $state(false);
  private audio?: AudioLike;

  constructor(
    private createAudio: () => AudioLike,
    private createEffect: (src: string) => AudioLike = () => ({ currentTime: 0, play() {}, pause() {} }),
  ) {}

  toggleEffects(): void {
    this.effectsOn = !this.effectsOn;
  }

  /** Plays a movement sound on a fresh audio element so overlapping plays work. No-op while effects are off. */
  playMove(src: string = DEFAULT_MOVE_SOUND): void {
    this.playEffect(src);
  }

  /** Plays an attack sound when a robot is attacked. No-op while effects are off. */
  playAttack(src: string = DEFAULT_ATTACK_SOUND): void {
    this.playEffect(src);
  }

  private playEffect(src: string): void {
    if (!this.effectsOn) return;
    try {
      Promise.resolve(this.createEffect(src).play()).catch(() => undefined);
    } catch {
      // Playback can be blocked or unsupported; sound effects are optional.
    }
  }

  /** Legacy naming: the "sound on" image is shown while the music is stopped. */
  get icon(): string {
    return this.playing ? SOUND_OFF_IMG : SOUND_ON_IMG;
  }

  toggle(): void {
    this.audio ??= this.createAudio();
    this.playing = !this.playing;
    if (this.playing) {
      void this.audio.play();
    } else {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
  }
}
