import { expect, test } from 'vitest';
import { Conquest } from './conquest.svelte';

test('starts with three pieces on each side', () => {
  const c = new Conquest(4, 4);
  expect(c.getAmountOfPieces(true)).toBe(3);
  expect(c.getAmountOfPieces(false)).toBe(3);
  expect(c.getAmountOfFreePieces()).toBe(10);
  expect(c.rows).toHaveLength(4);
  expect(c.rows[1][0]).toBe(c.gameTable[0][1]);
});

test('movable areas include adjacent squares and jumps in a line, not owned squares', () => {
  const c = new Conquest(5, 5);
  const targets = c.getMovableAreas(c.getPiece(0, 0)!).map((p) => `${p.x},${p.y}`);
  expect(targets.sort()).toEqual(['0,2', '2,0']);
  const adjacent = c.getMovableAreas(c.getPiece(1, 0)!).map((p) => `${p.x},${p.y}`);
  expect(adjacent).toContain('1,1');
  expect(adjacent).not.toContain('2,1');
});

test('a one square move clones, a jump leaves the origin and neighbours are converted', () => {
  const c = new Conquest(5, 5);
  c.movePiece(c.getPiece(1, 0)!, c.getPiece(1, 1)!);
  expect(c.getPiece(1, 0)!.owned).toBe(true);
  expect(c.getAmountOfPieces(true)).toBe(4);
  c.movePiece(c.getPiece(1, 0)!, c.getPiece(3, 0)!);
  expect(c.getPiece(1, 0)!.owned).toBe(false);
  expect(c.getAmountOfPieces(true)).toBe(4);

  const d = new Conquest(4, 2);
  d.movePiece(d.getPiece(1, 0)!, d.getPiece(1, 1)!);
  expect(d.getPiece(2, 1)!.playerPiece).toBe(true);
});

test('selecting a piece then a target moves it and the AI answers', () => {
  const c = new Conquest(5, 5);
  const piece = c.getPiece(1, 0)!;
  expect(c.select(c.getPiece(3, 3)!)).toBe(false);
  expect(c.selected).toBeUndefined();
  c.select(piece);
  expect(c.selected).toBe(piece);
  c.select(c.getPiece(1, 1)!);
  expect(c.selected).toBeUndefined();
  expect(c.getAmountOfPieces(true)).toBeGreaterThanOrEqual(3);
  expect(c.getAmountOfPieces(false)).toBeGreaterThan(3);
});

test('the AI picks a move that gives it the biggest lead', () => {
  const c = new Conquest(4, 2);
  c.movePiece(c.getPiece(1, 0)!, c.getPiece(1, 1)!);
  expect(c.playAITurn(() => 0)).toBe(true);
  expect(c.getAmountOfFreePieces()).toBe(0);
  expect(c.getAmountOfPieces(false)).toBe(5);
});

test('the AI cannot play without free squares next to its pieces', () => {
  const c = new Conquest(3, 2);
  expect(c.playAITurn()).toBe(false);
});

test('the game ends when the board is full', () => {
  const c = new Conquest(4, 2);
  c.select(c.getPiece(1, 0)!);
  expect(c.select(c.getPiece(1, 1)!, () => 0)).toBe(true);
  expect(c.getAmountOfPieces(true)).toBeLessThan(c.getAmountOfPieces(false));
});

test('copy is independent of the original', () => {
  const c = new Conquest(4, 4);
  const copy = c.copy();
  copy.movePiece(copy.getPiece(1, 0)!, copy.getPiece(1, 1)!);
  expect(c.getAmountOfPieces(true)).toBe(3);
  expect(copy.getAmountOfPieces(true)).toBe(4);
});

test('records the placed piece and the pieces it flips', () => {
  const c = new Conquest(4, 4);
  const enemy = c.getPiece(1, 1)!;
  enemy.owned = true;
  enemy.playerPiece = false;
  const before = c.moveId;
  c.movePiece(c.getPiece(0, 0)!, c.getPiece(0, 2)!);
  expect(c.placedPieces).toEqual([c.getPiece(0, 2)]);
  expect(c.capturedPieces).toEqual([]);
  c.movePiece(c.getPiece(0, 1)!, c.getPiece(1, 2)!);
  expect(c.capturedPieces).toEqual([enemy]);
  expect(enemy.playerPiece).toBe(true);
  expect(c.moveId).toBe(before + 2);
});

test('select clears the previous round and records the new moves', () => {
  const c = new Conquest(4, 4);
  c.select(c.getPiece(1, 0)!);
  c.select(c.getPiece(1, 1)!, () => 0);
  expect(c.placedPieces).toContain(c.getPiece(1, 1));
  expect(c.placedPieces.length).toBe(2);
});
