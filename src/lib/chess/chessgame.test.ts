import { expect, test } from 'vitest';
import type { Chess } from 'jschessrulz';
import type { ChessAI } from './ai';
import { ChessGame, detectMove, getCssNameForPiece } from './chessgame.svelte';
import { createPosition } from './chessservice';

type Script = [number, number, number, number][];

/** An AI that plays the given moves (fromX, fromY, toX, toY) one per turn. */
function scripted(moves: Script): ChessAI {
  return {
    playTurn(chess: Chess) {
      const [fx, fy, tx, ty] = moves.shift()!;
      chess.movePiece(createPosition(fx, fy), createPosition(tx, ty));
    },
  } as unknown as ChessAI;
}

test('css names for pieces', () => {
  expect(getCssNameForPiece(0)).toBe('');
  expect(getCssNameForPiece(1)).toBe('totter');
  expect(getCssNameForPiece(-2)).toBe('hunter_enemy');
  expect(getCssNameForPiece(6)).toBe('hacker');
});

test('a move is answered by the AI', () => {
  const game = new ChessGame(true, 'Ada', 30, scripted([[4, 1, 4, 3]]));
  expect(game.whitePieces).toHaveLength(16);
  game.selectPiece(4, 6);
  expect(game.isMovable(4, 4)).toBeTruthy();
  game.selectPiece(4, 4);
  expect(game.board[4][4]).not.toBe(0);
  expect(game.board[6][4]).toBe(0);
  expect(game.board[1][4]).toBe(0);
  expect(game.board[3][4]).not.toBe(0);
  expect(game.gameOver).toBe(false);
});

test('white loses to fool\'s mate', () => {
  const game = new ChessGame(true, 'Ada', 30, scripted([[4, 1, 4, 3], [3, 0, 7, 4]]));
  for (const [x, y] of [[5, 6], [5, 5], [6, 6], [6, 4]]) game.selectPiece(x, y);
  expect(game.gameOver).toBe(true);
  expect(game.win).toBe(false);
  expect(game.overText).toBe('Checkmate. Computer is winner.');
  game.selectPiece(0, 6);
  expect(game.isMovable(0, 5)).toBeFalsy();
});

test('the player wins by checkmating the AI', () => {
  const game = new ChessGame(false, 'Ada', 30, scripted([[5, 6, 5, 5], [6, 6, 6, 4]]));
  for (const [x, y] of [[4, 1], [4, 3], [3, 0], [7, 4]]) game.selectPiece(x, y);
  expect(game.gameOver).toBe(true);
  expect(game.win).toBe(true);
  expect(game.overText).toBe('Checkmate. Ada is winner.');
});

test('detectMove finds the move and flags captures', () => {
  const before = [[0, 0], [1, -1]];
  expect(detectMove(before, [[0, 0], [0, -1]])).toBeUndefined();
  expect(detectMove(before, [[0, 1], [0, -1]])).toEqual({ from: { x: 0, y: 1 }, to: { x: 1, y: 0 }, captured: false });
  expect(detectMove([[1, -1]], [[0, 1]])).toEqual({ from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, captured: true });
});

test('records the player move and the reply', () => {
  const game = new ChessGame(true, 'Ada', 5, scripted([[3, 1, 3, 3]]));
  expect(game.lastMoves).toEqual([]);
  game.selectPiece(4, 6);
  game.selectPiece(4, 4);
  expect(game.lastMoves).toEqual([
    { from: { x: 4, y: 6 }, to: { x: 4, y: 4 }, captured: false, id: 1 },
    { from: { x: 3, y: 1 }, to: { x: 3, y: 3 }, captured: false, id: 2 },
  ]);
  expect(game.moveId).toBe(2);
});

test('captures are flagged and the list restarts on the next player move', () => {
  const game = new ChessGame(true, 'Ada', 5, scripted([[3, 1, 3, 3], [3, 0, 3, 3]]));
  for (const [x, y] of [[4, 6], [4, 4], [4, 4], [3, 3]]) game.selectPiece(x, y);
  expect(game.lastMoves).toHaveLength(2);
  expect(game.lastMoves.map((move) => move.captured)).toEqual([true, true]);
  expect(game.lastMoves[0].to).toEqual({ x: 3, y: 3 });
});
