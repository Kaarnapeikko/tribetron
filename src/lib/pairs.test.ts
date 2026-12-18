import { afterEach, expect, test, vi } from 'vitest';
import { PairsGame } from './pairs.svelte';
import type { Card } from './pairs.svelte';

afterEach(() => vi.restoreAllMocks());

const types = ['totter', 'hunter', 'medic'];

function cardsOf(game: PairsGame, typeName: string): Card[] {
  return game.rows.flat().filter((card) => card.typeName === typeName);
}

test('deals two cards per pair in rows of four', () => {
  const game = new PairsGame(types, 3, 10, 20);
  expect(game.rows.map((row) => row.length)).toEqual([4, 2]);
  for (const type of types) expect(cardsOf(game, type)).toHaveLength(2);
  expect(game.pairsLeft).toBe(3);
});

test('refuses more pairs than bot types', () => {
  expect(() => new PairsGame(types, 4, 10, 20)).toThrow('Too many pairs');
});

test('a matching pair stays turned and reduces the pairs left', () => {
  const game = new PairsGame(types, 3, 10, 20);
  const [a, b] = cardsOf(game, 'totter');
  game.click(a);
  game.click(b);
  expect(game.pairsLeft).toBe(2);
  expect(game.clicks).toBe(2);
  expect(a.turned && b.turned).toBe(true);
});

test('a mismatch turns back when the next card is clicked', () => {
  const game = new PairsGame(types, 3, 10, 20);
  const [t] = cardsOf(game, 'totter');
  const [h1, h2] = cardsOf(game, 'hunter');
  game.click(t);
  game.click(h1);
  expect(t.turned && h1.turned).toBe(true);
  game.click(h2);
  expect(t.turned).toBe(false);
  expect(h1.turned).toBe(false);
  expect(h2.turned).toBe(true);
  expect(game.pairsLeft).toBe(3);
});

test('clicking a turned card is ignored', () => {
  const game = new PairsGame(types, 3, 10, 20);
  const [a] = cardsOf(game, 'totter');
  game.click(a);
  game.click(a);
  expect(game.clicks).toBe(1);
});

test('finding every pair wins', () => {
  const game = new PairsGame(types, 3, 10, 20);
  for (const type of types) cardsOf(game, type).forEach((card) => game.click(card));
  expect(game.victory).toBe(true);
  expect(game.over).toBe(true);
  expect(game.message).toContain('passed this memory challenge');
});

test('running out of clicks loses and locks the board', () => {
  const game = new PairsGame(types, 3, 3, 20);
  const [t] = cardsOf(game, 'totter');
  const [h] = cardsOf(game, 'hunter');
  const [m] = cardsOf(game, 'medic');
  game.click(t);
  game.click(h);
  game.click(m);
  expect(game.victory).toBe(false);
  expect(game.over).toBe(true);
  expect(game.message).toContain('memory is flawed');
  const clicks = game.clicks;
  game.click(cardsOf(game, 'medic')[1]);
  expect(game.clicks).toBe(clicks);
});

test('finding the last pair with the last click still wins', () => {
  const game = new PairsGame(['totter'], 1, 2, 20);
  game.rows.flat().forEach((card) => game.click(card));
  expect(game.victory).toBe(true);
  expect(game.message).toContain('passed');
});
