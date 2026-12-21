import { expect, test } from 'vitest';
import { BATTLE_ROUTES, HUB_ROUTES } from './router.svelte';
import { trackForRoute } from './music.svelte';

test.each(HUB_ROUTES)('hub route %s plays the menu track', (path) => {
  expect(trackForRoute(path)).toBe('menu');
});

test.each(BATTLE_ROUTES)('battle route %s plays the battle track until the battle is over', (path) => {
  expect(trackForRoute(path)).toBe('battle');
  expect(trackForRoute(path, 'victory')).toBe('victory');
  expect(trackForRoute(path, 'defeat')).toBe('defeat');
});

test('victory route and minigames', () => {
  expect(trackForRoute('/victory')).toBe('victory');
  expect(trackForRoute('/chess')).toBe('battle');
  expect(trackForRoute('/pairs')).toBe('battle');
});
