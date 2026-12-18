import { expect, test, vi } from 'vitest';
import { SOUND_OFF_IMG, SOUND_ON_IMG, Sound } from './sound.svelte';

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
