import type { Chess } from 'jschessrulz';
import { createAI } from './ai';
import type { ChessAI } from './ai';
import { createPosition, getNewChess } from './chessservice';

const cssNames = ['totter', 'hunter', 'medic', 'psycho', 'lazor', 'hacker'];

/** Port of ChessController.getCssNameForPiece: positive pieces are white, negative are black ("_enemy"). */
export function getCssNameForPiece(piece: number): string {
  if (piece === 0) return '';
  const name = cssNames[Math.abs(piece) - 1];
  return piece < 0 ? name + '_enemy' : name;
}

export interface ChessMove {
  from: { x: number; y: number };
  to: { x: number; y: number };
  captured: boolean;
  /** Value of `ChessGame.moveId` when the move was made, used to restart its animation. */
  id?: number;
}

function countPieces(board: readonly (readonly number[])[]): number {
  return board.flat().filter((slot) => slot !== 0).length;
}

/** Finds the move that turned `before` into `after`: the emptied square, the occupied square and whether a piece was lost. */
export function detectMove(before: readonly (readonly number[])[], after: readonly (readonly number[])[]): ChessMove | undefined {
  let from: ChessMove['from'] | undefined;
  let to: ChessMove['to'] | undefined;
  for (let y = 0; y < after.length; y++) {
    for (let x = 0; x < after[y].length; x++) {
      if (before[y][x] === after[y][x]) continue;
      if (after[y][x] === 0) from ??= { x, y };
      else to ??= { x, y };
    }
  }
  if (!from || !to) return undefined;
  return { from, to, captured: countPieces(after) < countPieces(before) };
}

/** Port of ChessController: the player plays one colour against the AI. */
export class ChessGame {
  readonly chess: Chess;
  readonly ai: ChessAI;
  /** Changes with every move because the chess object is not reactive. */
  tick = $state(0);
  /** Moves made since the player last acted (the player's move and the reply), for the move and capture animations. */
  lastMoves = $state.raw<ChessMove[]>([]);
  moveId = $state(0);
  gameOver = $state(false);
  win = $state(false);
  overText = $state('');
  blackPieces = $state.raw<number[]>([]);
  whitePieces = $state.raw<number[]>([]);

  constructor(
    readonly aiOnBlack: boolean,
    readonly playerName: string,
    readonly reward: number,
    ai: ChessAI = createAI(aiOnBlack),
  ) {
    this.chess = getNewChess();
    this.ai = ai;
    this.checkState();
    if (!aiOnBlack) this.aiTurn();
  }

  get board(): number[][] {
    void this.tick;
    return this.chess.board;
  }

  isMovable(x: number, y: number): boolean {
    void this.tick;
    return !this.gameOver && this.chess.isMovable(x, y);
  }

  selectPiece(x: number, y: number): void {
    if (this.gameOver) return;
    if (!this.chess.selected || this.chess.canSetSelected(x, y)) {
      this.chess.setSelected(x, y);
      this.tick++;
    } else if (this.chess.isMovable(x, y)) {
      const before = this.snapshot();
      this.lastMoves = [];
      this.chess.movePiece(this.chess.selected, createPosition(x, y));
      this.recordMove(before);
      this.checkState();
      if (!this.gameOver) this.aiTurn();
    }
  }

  aiTurn(): void {
    const before = this.snapshot();
    this.ai.playTurn(this.chess);
    this.recordMove(before);
    this.checkState();
  }

  private snapshot(): number[][] {
    return this.chess.board.map((row) => [...row]);
  }

  private recordMove(before: number[][]): void {
    const move = detectMove(before, this.chess.board);
    if (!move) return;
    this.moveId++;
    this.lastMoves = [...this.lastMoves, { ...move, id: this.moveId }];
  }

  private checkState(): void {
    this.blackPieces = this.chess.getBlackPieces();
    this.whitePieces = this.chess.getWhitePieces();
    this.gameOver = this.chess.isGameOver();
    if (this.gameOver) this.setOverText();
    this.tick++;
  }

  private setOverText(): void {
    const chess = this.chess;
    if (chess.isStaleMate()) {
      this.overText = 'Stalemate';
    } else if (chess.isCheckMate()) {
      if (this.aiOnBlack !== chess.turnOfWhite) {
        this.win = true;
        this.overText = 'Checkmate. ' + this.playerName + ' is winner.';
      } else {
        this.overText = 'Checkmate. Computer is winner.';
      }
    } else if (chess.isInsufficientMaterial()) {
      this.overText = 'Insufficient material';
    } else if (chess.isThreefoldRepetition()) {
      this.overText = 'Threefold repetition';
    } else if (chess.isOverMoveLimit()) {
      this.overText = 'Move limit reached';
    } else {
      this.overText = 'Game over for unknown reason?';
    }
  }
}
