export interface AudioLike {
  currentTime: number;
  play(): unknown;
  pause(): void;
}

export const SOUND_ON_IMG = 'img/soundOn.png';
export const SOUND_OFF_IMG = 'img/soundOff.png';

/** Port of SoundController. The audio element is created on the first toggle. */
export class Sound {
  playing = $state(false);
  private audio?: AudioLike;

  constructor(private createAudio: () => AudioLike) {}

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
