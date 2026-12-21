import { beforeEach, expect, test, vi } from 'vitest';
import { resetAudioSettings } from './settings';
import { DEFAULT_ATTACK_SOUND, DEFAULT_MOVE_SOUND, DEFAULT_SOUNDS, type SoundEvent, SOUND_OFF_IMG, SOUND_ON_IMG, Sound } from './sound.svelte';

beforeEach(() => resetAudioSettings());

function setup() {
  const audio = { currentTime: 0, play: vi.fn(), pause: vi.fn() };
  const createAudio = vi.fn(() => audio);
  return { audio, createAudio, sound: new Sound(createAudio) };
}

test('toggle plays and swaps the icon', () => {
  const { audio, sound, createAudio } = setup();
  expect(sound.icon).toBe(SOUND_ON_IMG);
  expect(createAudio).not.toHaveBeenCalled();
  sound.toggle();
  expect(audio.play).toHaveBeenCalledOnce();
  expect(sound.playing).toBe(true);
  expect(sound.icon).toBe(SOUND_OFF_IMG);
});

test('second toggle pauses and rewinds', () => {
  const { audio, sound, createAudio } = setup();
  sound.toggle();
  audio.currentTime = 42;
  sound.toggle();
  expect(audio.pause).toHaveBeenCalledOnce();
  expect(audio.currentTime).toBe(0);
  expect(sound.icon).toBe(SOUND_ON_IMG);
  expect(createAudio).toHaveBeenCalledOnce();
});

function setupEffects() {
  const effect: { currentTime: number; volume?: number; play: () => Promise<void>; pause: () => void } = {
    currentTime: 0,
    play: vi.fn(() => Promise.resolve()),
    pause: vi.fn(),
  };
  const createEffect = vi.fn(() => effect);
  const sound = new Sound(() => effect, createEffect);
  return { effect, createEffect, sound };
}

test('sound effects are off by default and do not play', () => {
  const { sound, createEffect } = setupEffects();
  expect(sound.effectsOn).toBe(false);
  sound.playMove();
  expect(createEffect).not.toHaveBeenCalled();
});

test('playMove uses the default clip when effects are on', () => {
  const { sound, createEffect, effect } = setupEffects();
  sound.toggleEffects();
  sound.playMove();
  expect(createEffect).toHaveBeenCalledWith(DEFAULT_MOVE_SOUND);
  expect(effect.play).toHaveBeenCalledOnce();
});

test('playMove uses an overriding clip and toggling is independent of music', () => {
  const { sound, createEffect } = setupEffects();
  sound.toggleEffects();
  sound.playMove('sfx/custom.wav');
  expect(createEffect).toHaveBeenCalledWith('sfx/custom.wav');
  expect(sound.playing).toBe(false);
  sound.toggleEffects();
  expect(sound.effectsOn).toBe(false);
});

test('playAttack uses the default clip, an override, and respects the toggle', () => {
  const { sound, createEffect } = setupEffects();
  sound.playAttack();
  expect(createEffect).not.toHaveBeenCalled();
  sound.toggleEffects();
  sound.playAttack();
  expect(createEffect).toHaveBeenLastCalledWith(DEFAULT_ATTACK_SOUND);
  sound.playAttack('sfx/custom.wav');
  expect(createEffect).toHaveBeenLastCalledWith('sfx/custom.wav');
});

test('playMove swallows rejected play promises', async () => {
  const sound = new Sound(
    () => ({ currentTime: 0, play: vi.fn(), pause: vi.fn() }),
    () => ({ currentTime: 0, play: () => Promise.reject(new Error('blocked')), pause: vi.fn() }),
  );
  sound.toggleEffects();
  expect(() => sound.playMove()).not.toThrow();
  await Promise.resolve();
});

const events = Object.keys(DEFAULT_SOUNDS) as SoundEvent[];

test.each(events)('play(%s) uses the default clip only when effects are on', (event) => {
  const { sound, createEffect } = setupEffects();
  sound.play(event);
  expect(createEffect).not.toHaveBeenCalled();
  sound.toggleEffects();
  sound.play(event);
  expect(createEffect).toHaveBeenCalledExactlyOnceWith(DEFAULT_SOUNDS[event]);
});

test('play uses a robot override', () => {
  const { sound, createEffect } = setupEffects();
  sound.toggleEffects();
  sound.play('explosion', 'sfx/boom.wav');
  expect(createEffect).toHaveBeenCalledWith('sfx/boom.wav');
});

test('effects volume is applied to effect audio and persisted', () => {
  const { sound, effect } = setupEffects();
  sound.toggleEffects();
  sound.setEffectsVolume(0.25);
  sound.play('heal');
  expect(effect.volume).toBe(0.25);
  expect(new Sound(() => effect).effectsVolume).toBe(0.25);
});

test('music volume is applied on first toggle and live afterwards', () => {
  const { sound, audio } = setup() as ReturnType<typeof setup> & { audio: { volume?: number } };
  sound.setMusicVolume(0.3);
  sound.toggle();
  expect(audio.volume).toBe(0.3);
  sound.setMusicVolume(0.9);
  expect(audio.volume).toBe(0.9);
  expect(sound.musicVolume).toBe(0.9);
});

const clips = import.meta.glob('/public/sfx/*.wav', { query: '?url', import: 'default' });

test('every default clip exists in public/sfx', () => {
  for (const clip of Object.values(DEFAULT_SOUNDS)) {
    expect(Object.keys(clips), clip).toContain('/public/' + clip);
  }
});
