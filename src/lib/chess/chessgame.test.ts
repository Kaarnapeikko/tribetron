import { expect, test } from 'vitest';
import type { Chess } from 'jschessrulz';
import type { ChessAI } from './ai';
import { ChessGame, getCssNameForPiece } from './chessgame.svelte';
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
