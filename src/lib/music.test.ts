import { expect, test } from 'vitest';
import { BATTLE_ROUTES, HUB_ROUTES, MINIGAME_ROUTES } from './router.svelte';
import { TRACK_SOURCES, trackForRoute } from './music.svelte';

test.each(HUB_ROUTES.filter((p) => p !== '/shop'))('hub route %s plays the menu track', (path) => {
  expect(trackForRoute(path)).toBe('menu');
});

test('shop route plays its own shop track', () => {
  expect(trackForRoute('/shop')).toBe('shop');
  expect(TRACK_SOURCES.shop).toBe('music/shop.wav');
});

test('rumble plays the original main track, whatever the battle outcome', () => {
  expect(trackForRoute('/rumble')).toBe('menu');
  expect(trackForRoute('/rumble', 'victory')).toBe('menu');
  expect(trackForRoute('/rumble', 'defeat')).toBe('menu');
  expect(TRACK_SOURCES.menu).toBe('Tribetron.mp3');
});

test.each(BATTLE_ROUTES.filter((p) => p !== '/rumble'))('battle route %s plays the battle track until the battle is over', (path) => {
  expect(trackForRoute(path)).toBe('battle');
  expect(trackForRoute(path, 'victory')).toBe('victory');
  expect(trackForRoute(path, 'defeat')).toBe('defeat');
});

test('victory route plays the victory track', () => {
  expect(trackForRoute('/victory')).toBe('victory');
});

test.each([
  ['/pairs', 'pairs'],
  ['/conquest', 'conquest'],
  ['/chess', 'chess'],
  ['/venture', 'venture'],
] as const)('minigame route %s has its own track %s', (path, track) => {
  expect(trackForRoute(path)).toBe(track);
});

test('every minigame route has a distinct track that is not the battle or menu track', () => {
  const tracks = MINIGAME_ROUTES.filter((p) => p !== '/victory').map((p) => trackForRoute(p));
  expect(new Set(tracks).size).toBe(tracks.length);
  expect(tracks).not.toContain('battle');
  expect(tracks).not.toContain('menu');
});

test('every track has a distinct source file', () => {
  const sources = Object.values(TRACK_SOURCES);
  expect(new Set(sources).size).toBe(sources.length);
});
