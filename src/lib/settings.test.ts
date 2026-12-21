import { beforeEach, describe, expect, it } from 'vitest';
import * as settings from './settings';

describe('settings', () => {
  beforeEach(() => settings.resetSpeed());

  it('defaults to speed 1.5', () => {
    expect(settings.getGameSpeed()).toBe(1.5);
    expect(settings.getSpeedOptions()).toEqual([0.5, 1, 1.5, 2, 2.5]);
  });

  it('decrease moves to higher multiplier until the end', () => {
    settings.decreaseSpeed();
    expect(settings.getGameSpeed()).toBe(2);
    settings.decreaseSpeed();
    expect(settings.getGameSpeed()).toBe(2.5);
    expect(settings.canDecreaseSpeed()).toBe(false);
    settings.decreaseSpeed();
    expect(settings.getGameSpeed()).toBe(2.5);
  });

  it('increase moves to lower multiplier until the start', () => {
    settings.increaseSpeed();
    settings.increaseSpeed();
    expect(settings.getGameSpeed()).toBe(0.5);
    expect(settings.canIncreaseSpeed()).toBe(false);
    settings.increaseSpeed();
    expect(settings.getGameSpeed()).toBe(0.5);
    expect(settings.canDecreaseSpeed()).toBe(true);
  });
});

describe('audio settings', () => {
  beforeEach(() => settings.resetAudioSettings());

  it('has defaults', () => {
    expect(settings.getMusicVolume()).toBe(0.5);
    expect(settings.getEffectsVolume()).toBe(0.7);
  });

  it('clamps values and ignores NaN', () => {
    settings.setMusicVolume(3);
    settings.setEffectsVolume(-1);
    expect(settings.getMusicVolume()).toBe(1);
    expect(settings.getEffectsVolume()).toBe(0);
    settings.setMusicVolume(Number.NaN);
    expect(settings.getMusicVolume()).toBe(1);
  });

  it('persists and reloads, and survives localStorage.clear via persistAudioSettings', () => {
    settings.setMusicVolume(0.2);
    settings.setEffectsVolume(0.4);
    localStorage.clear();
    settings.persistAudioSettings();
    settings.reloadAudioSettings();
    expect(settings.getMusicVolume()).toBe(0.2);
    expect(settings.getEffectsVolume()).toBe(0.4);
  });

  it('falls back to defaults on invalid storage', () => {
    localStorage.setItem('tribetronSettings.audio', '{nope');
    settings.reloadAudioSettings();
    expect(settings.getMusicVolume()).toBe(0.5);
    localStorage.setItem('tribetronSettings.audio', JSON.stringify({ music: 'x', effects: 9 }));
    settings.reloadAudioSettings();
    expect(settings.getMusicVolume()).toBe(0.5);
    expect(settings.getEffectsVolume()).toBe(1);
  });
});
