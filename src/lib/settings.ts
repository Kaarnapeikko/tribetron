const gameSpeedMultipliers = [0.5, 1.0, 1.5, 2.0, 2.5];

let selectedGameSpeed = gameSpeedMultipliers[2];

export function getGameSpeed(): number {
  return selectedGameSpeed;
}

export function getSpeedOptions(): number[] {
  return gameSpeedMultipliers;
}

export function canDecreaseSpeed(): boolean {
  return gameSpeedMultipliers.indexOf(selectedGameSpeed) < gameSpeedMultipliers.length - 1;
}

export function canIncreaseSpeed(): boolean {
  return gameSpeedMultipliers.indexOf(selectedGameSpeed) > 0;
}

/** Legacy semantics: decreasing moves to the next higher multiplier. */
export function decreaseSpeed(): void {
  if (canDecreaseSpeed()) {
    selectedGameSpeed = gameSpeedMultipliers[gameSpeedMultipliers.indexOf(selectedGameSpeed) + 1];
  }
}

export function increaseSpeed(): void {
  if (canIncreaseSpeed()) {
    selectedGameSpeed = gameSpeedMultipliers[gameSpeedMultipliers.indexOf(selectedGameSpeed) - 1];
  }
}

/** Restores the default speed (for tests and new games). */
export function resetSpeed(): void {
  selectedGameSpeed = gameSpeedMultipliers[2];
}

const AUDIO_KEY = 'tribetronSettings.audio';
const DEFAULT_MUSIC_VOLUME = 0.5;
const DEFAULT_EFFECTS_VOLUME = 0.7;

function clamp01(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;
}

function loadAudio(): { music: number; effects: number } {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(AUDIO_KEY) ?? 'null');
    if (parsed !== null && typeof parsed === 'object') {
      const { music, effects } = parsed as Record<string, unknown>;
      return {
        music: typeof music === 'number' ? clamp01(music, DEFAULT_MUSIC_VOLUME) : DEFAULT_MUSIC_VOLUME,
        effects: typeof effects === 'number' ? clamp01(effects, DEFAULT_EFFECTS_VOLUME) : DEFAULT_EFFECTS_VOLUME,
      };
    }
  } catch {
    // Missing, invalid or unavailable storage: use defaults.
  }
  return { music: DEFAULT_MUSIC_VOLUME, effects: DEFAULT_EFFECTS_VOLUME };
}

const initialAudio = loadAudio();
let musicVolume = initialAudio.music;
let effectsVolume = initialAudio.effects;

/** Writes the volumes to localStorage. Also called after saves, which clear the whole storage. */
export function persistAudioSettings(): void {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify({ music: musicVolume, effects: effectsVolume }));
  } catch {
    // Storage may be unavailable or full; volumes then last for the session only.
  }
}

export function getMusicVolume(): number {
  return musicVolume;
}

export function getEffectsVolume(): number {
  return effectsVolume;
}

export function setMusicVolume(value: number): void {
  musicVolume = clamp01(value, musicVolume);
  persistAudioSettings();
}

export function setEffectsVolume(value: number): void {
  effectsVolume = clamp01(value, effectsVolume);
  persistAudioSettings();
}

/** Restores default volumes and clears the stored copy (for tests). */
export function resetAudioSettings(): void {
  musicVolume = DEFAULT_MUSIC_VOLUME;
  effectsVolume = DEFAULT_EFFECTS_VOLUME;
  try {
    localStorage.removeItem(AUDIO_KEY);
  } catch {
    // ignore
  }
}

/** Re-reads the volumes from storage (for tests simulating a reload). */
export function reloadAudioSettings(): void {
  const loaded = loadAudio();
  musicVolume = loaded.music;
  effectsVolume = loaded.effects;
}
