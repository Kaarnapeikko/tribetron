import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { browserLocation } from '../browser';
import { BATTLE_ROUTES, HUB_ROUTES, PLACEHOLDER_ROUTES, Router, buildHash, memoryLocation, parseHash } from './router.svelte';

test('parses path and query', () => {
  expect(parseHash('#/botinfo?type=hunter')).toEqual({ path: '/botinfo', params: { type: 'hunter' } });
  expect(parseHash('')).toEqual({ path: '/', params: {} });
  expect(buildHash('/sellorrepair', { bot: '2' })).toBe('#/sellorrepair?bot=2');
});

test.each([...HUB_ROUTES, ...BATTLE_ROUTES, ...PLACEHOLDER_ROUTES])('knows the route %s', (path) => {
  const router = new Router(memoryLocation('#' + path));
  expect(router.path).toBe(path);
});

test('unknown route redirects to main', () => {
  const location = memoryLocation('#/nowhere');
  const router = new Router(location);
  expect(router.path).toBe('/');
  expect(location.read()).toBe('#/');
});

test('navigate changes path and params', () => {
  const router = new Router(memoryLocation());
  router.navigate('/botinfo', { type: 'box' });
  expect(router.path).toBe('/botinfo');
  expect(router.params).toEqual({ type: 'box' });
});

describe('browser location', () => {
  let router: Router;
  beforeEach(() => {
    window.location.hash = '';
    router = new Router(browserLocation);
    router.start();
  });
  afterEach(() => router.dispose());

  test('follows hash changes of the window', () => {
    window.location.hash = '#/shop';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(router.path).toBe('/shop');
    window.location.hash = '#/bogus';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(router.path).toBe('/');
    expect(window.location.hash).toBe('#/');
  });

  test('stops listening after dispose', () => {
    router.dispose();
    window.location.hash = '#/help';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(router.path).toBe('/');
  });
});
