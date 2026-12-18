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

/** Port of ChessController: the player plays one colour against the AI. */
export class ChessGame {
  readonly chess: Chess;
  readonly ai: ChessAI;
  /** Changes with every move because the chess object is not reactive. */
  tick = $state(0);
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
      this.chess.movePiece(this.chess.selected, createPosition(x, y));
      this.checkState();
      if (!this.gameOver) this.aiTurn();
    }
  }

  aiTurn(): void {
    this.ai.playTurn(this.chess);
    this.checkState();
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
