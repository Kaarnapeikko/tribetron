import { SvelteMap } from 'svelte/reactivity';

/** One square of the conquest board. */
export class ConquestPiece {
  playerPiece = $state(false);
  owned = $state(false);

  constructor(
    readonly x: number,
    readonly y: number,
    playerPiece = false,
    owned = false,
  ) {
    this.playerPiece = playerPiece;
    this.owned = owned;
  }

  getClass(): string {
    if (!this.owned) return '';
    return this.playerPiece ? 'multiplicator' : 'multiplicator_enemy';
  }

  distanceFromPiece(piece: ConquestPiece): number {
    return Math.abs(piece.x - this.x) + Math.abs(piece.y - this.y);
  }

  isInSameLine(piece: ConquestPiece): boolean {
    return piece.x === this.x || piece.y === this.y;
  }

  /** Occupies this square. A jump of more than one square leaves the origin empty. */
  turn(selected: ConquestPiece): void {
    this.playerPiece = selected.playerPiece;
    this.owned = true;
    if (selected.distanceFromPiece(this) > 1) {
      selected.playerPiece = false;
      selected.owned = false;
    }
  }
}

/** Port of the Conquest model in ConquestController. `gameTable[x][y]`. */
export class Conquest {
  readonly gameTable: ConquestPiece[][];
  selected = $state.raw<ConquestPiece | undefined>();
  /** Squares occupied by the latest moves and the squares they flipped, for the capture animation. */
  placedPieces = $state.raw<ConquestPiece[]>([]);
  capturedPieces = $state.raw<ConquestPiece[]>([]);
  /** Changes with every move so the screen can restart the animation. */
  moveId = $state(0);
  /** Id of the move that last placed or captured each piece, so an animation is not replayed by a later move. */
  pieceMoveIds = new SvelteMap<ConquestPiece, number>();

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.gameTable = [];
    for (let x = 0; x < width; x++) {
      const column: ConquestPiece[] = [];
      for (let y = 0; y < height; y++) column.push(new ConquestPiece(x, y));
      this.gameTable.push(column);
    }
    this.gameTable[0][0] = new ConquestPiece(0, 0, true, true);
    this.gameTable[0][1] = new ConquestPiece(0, 1, true, true);
    this.gameTable[1][0] = new ConquestPiece(1, 0, true, true);
    this.gameTable[width - 1][height - 1] = new ConquestPiece(width - 1, height - 1, false, true);
    this.gameTable[width - 2][height - 1] = new ConquestPiece(width - 2, height - 1, false, true);
    this.gameTable[width - 1][height - 2] = new ConquestPiece(width - 1, height - 2, false, true);
  }

  /** Pieces by screen row, `rows[y][x]`. */
  get rows(): ConquestPiece[][] {
    return Array.from({ length: this.height }, (_, y) => this.gameTable.map((column) => column[y]));
  }

  get pieces(): ConquestPiece[] {
    return this.gameTable.flat();
  }

  getMovableAreas(piece: ConquestPiece): ConquestPiece[] {
    return this.pieces.filter((other) => {
      const distance = piece.distanceFromPiece(other);
      return !other.owned && (distance < 2 || (distance < 3 && piece.isInSameLine(other)));
    });
  }

  hasMovableArea(piece: ConquestPiece): boolean {
    return this.getMovableAreas(piece).length > 0;
  }

  isSelectable(piece: ConquestPiece, playerTurn: boolean): boolean {
    const selected = this.selected;
    const candidates = this.pieces.filter((other) => {
      if (selected) {
        const distance = other.distanceFromPiece(selected);
        return !other.owned && (distance < 2 || (distance < 3 && other.isInSameLine(selected)));
      }
      return other.owned && playerTurn === other.playerPiece && this.hasMovableArea(other);
    });
    return candidates.includes(piece);
  }

  getSelectablePieces(playerTurn: boolean): ConquestPiece[] {
    return this.pieces.filter((piece) => this.isSelectable(piece, playerTurn));
  }

  getPiecesNextToPiece(piece: ConquestPiece): ConquestPiece[] {
    return this.pieces.filter((other) => other.distanceFromPiece(piece) < 2);
  }

  movePiece(selected: ConquestPiece, target: ConquestPiece): void {
    target.turn(selected);
    const captured: ConquestPiece[] = [];
    for (const piece of this.getPiecesNextToPiece(target)) {
      if (piece === target || !piece.owned) continue;
      if (piece.playerPiece !== target.playerPiece) captured.push(piece);
      piece.playerPiece = target.playerPiece;
    }
    this.placedPieces = [...this.placedPieces, target];
    this.capturedPieces = [...this.capturedPieces, ...captured];
    this.moveId++;
    for (const piece of [target, ...captured]) this.pieceMoveIds.set(piece, this.moveId);
  }

  getAmountOfPieces(player: boolean): number {
    return this.pieces.filter((piece) => piece.owned && piece.playerPiece === player).length;
  }

  getAmountOfFreePieces(): number {
    return this.pieces.filter((piece) => !piece.owned).length;
  }

  getPiece(x: number, y: number): ConquestPiece | undefined {
    return this.gameTable[x]?.[y];
  }

  /** Independent copy used by the AI to try a move. */
  copy(): Conquest {
    const clone = new Conquest(this.width, this.height);
    for (const piece of this.pieces) {
      const target = clone.gameTable[piece.x][piece.y];
      target.owned = piece.owned;
      target.playerPiece = piece.playerPiece;
    }
    return clone;
  }

  /** Port of playAITurn: picks one of the moves that leave the AI the biggest lead. Returns false when it cannot move. */
  playAITurn(random: () => number = Math.random): boolean {
    const selectable = this.getSelectablePieces(false);
    if (selectable.length < 1) return false;
    const moves: { from: ConquestPiece; to: ConquestPiece; score: number }[] = [];
    for (const from of selectable) {
      for (const to of this.getMovableAreas(from)) {
        const trial = this.copy();
        trial.movePiece(trial.gameTable[from.x][from.y], trial.gameTable[to.x][to.y]);
        moves.push({ from, to, score: trial.getAmountOfPieces(false) - trial.getAmountOfPieces(true) });
      }
    }
    const best = Math.max(...moves.map((move) => move.score));
    const equal = moves.filter((move) => move.score === best);
    const move = equal[Math.floor(random() * equal.length)];
    this.movePiece(move.from, move.to);
    return true;
  }

  /**
   * Player click. Returns true when the game is over afterwards. Selecting a piece and then a target
   * moves, then the AI answers (and keeps moving while the player has no move).
   */
  select(piece: ConquestPiece, random?: () => number): boolean {
    if (!this.isSelectable(piece, true)) return false;
    if (!this.selected) {
      this.selected = piece;
      return false;
    }
    this.placedPieces = [];
    this.capturedPieces = [];
    this.pieceMoveIds.clear();
    this.movePiece(this.selected, piece);
    this.selected = undefined;
    this.playAITurn(random);
    while (this.getSelectablePieces(true).length < 1 && this.playAITurn(random)) {
      // The player cannot move, so the AI keeps playing.
    }
    // The legacy game also froze when neither side could move on a board that was not full.
    return this.getAmountOfFreePieces() < 1 || this.getSelectablePieces(true).length < 1;
  }
}
