import { shuffle } from './random';

export const CARDS_PER_ROW = 4;

export class Card {
  turned = $state(false);

  constructor(readonly typeName: string) {}
}

/** Port of PairsController: a memory game where a limited number of clicks find all pairs. */
export class PairsGame {
  rows: Card[][];
  pairsLeft = $state(0);
  clicks = $state(0);
  victory = $state(false);
  over = $state(false);
  message = $state('');
  /** The last pair of cards that was compared, so the screen can pulse them. `id` changes with every comparison. */
  lastResult = $state.raw<{ id: number; kind: 'match' | 'mismatch'; cards: Card[] } | undefined>();
  private selected: Card[] = [];
  private resultId = 0;

  constructor(
    typeNames: readonly string[],
    pairs: number,
    readonly maxClicks: number,
    readonly reward: number,
  ) {
    if (pairs > typeNames.length) throw new Error('Too many pairs');
    this.pairsLeft = pairs;
    const cards: Card[] = [];
    for (const typeName of typeNames.slice(0, pairs)) cards.push(new Card(typeName), new Card(typeName));
    this.rows = [];
    const shuffled = shuffle(cards);
    for (let i = 0; i < shuffled.length; i += CARDS_PER_ROW) this.rows.push(shuffled.slice(i, i + CARDS_PER_ROW));
  }

  click(card: Card): void {
    if (card.turned || this.over) return;
    this.clicks++;
    card.turned = true;
    if (this.selected.length === 2) {
      this.selected.forEach((other) => (other.turned = false));
      this.selected = [card];
    } else if (this.selected.length === 1 && this.selected[0].typeName === card.typeName) {
      this.lastResult = { id: ++this.resultId, kind: 'match', cards: [this.selected[0], card] };
      this.selected = [];
      this.pairsLeft--;
    } else {
      if (this.selected.length === 1) this.lastResult = { id: ++this.resultId, kind: 'mismatch', cards: [this.selected[0], card] };
      this.selected.push(card);
    }
    if (this.pairsLeft < 1) {
      this.victory = true;
      this.finish('You have passed this memory challenge. Collect your reward and continue campaign');
    } else if (this.clicks >= this.maxClicks) {
      // The legacy code also reported a defeat when the last click found the last pair, while still allowing the reward.
      this.finish('Your memory is flawed. Press "Skip" to continue campaign.');
    }
  }

  private finish(message: string): void {
    this.over = true;
    this.message = message;
  }
}
