import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ChessAI } from '../lib/chess/ai';
import { createPosition } from '../lib/chess/chessservice';
import { Conquest } from '../lib/conquest.svelte';
import { getLog } from '../lib/battlelog.svelte';
import { noGraphics } from '../lib/robots/graphics';
import { createRobotRegistry } from '../lib/robots/registry';
import { Router, memoryLocation, setRouter } from '../lib/router.svelte';
import { Session, setSession } from '../lib/session.svelte';
import { getGameSpeed, resetSpeed } from '../lib/settings';
import type { Scenario } from '../lib/types';
import Chess from './Chess.svelte';
import Conquest_ from './Conquest.svelte';
import Pairs from './Pairs.svelte';
import Venture from './Venture.svelte';
import Victory from './Victory.svelte';

function prepare(scenario?: Scenario) {
  const router = new Router(memoryLocation('#/'));
  const session = new Session({ registry: createRobotRegistry({ graphics: noGraphics }) });
  setRouter(router);
  setSession(session);
  session.startCampaign('Ada', 'Rustbots');
  session.scenario = scenario;
  return { router, session };
}

beforeEach(() => {
  getLog().reset();
  resetSpeed();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  setRouter(undefined);
  setSession(undefined);
  resetSpeed();
});

const pairs: Scenario = { type: 'pairs', reward: 25, maxClicks: 6, pairs: 2 };

function cards(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('button.card')];
}

function typeOf(card: HTMLElement): string {
  return [...card.classList].find((name) => !['robot', 'card'].includes(name))!;
}

test('pairs: flipping a matching pair, winning and collecting the reward', async () => {
  const { router, session } = prepare(pairs);
  const { container } = render(Pairs, {});
  const all = cards(container);
  expect(all).toHaveLength(4);
  expect(container.querySelectorAll('img.turned-card')).toHaveLength(4);
  expect((screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement).disabled).toBe(true);

  const first = all[0];
  await fireEvent.click(first);
  expect(container.querySelectorAll('img.turned-card')).toHaveLength(3);
  expect(container.textContent).toContain('Clicks: 1/6');
  const match = all.find((card) => card !== first && typeOf(card) === typeOf(first))!;
  await fireEvent.click(match);
  expect(container.textContent).toContain('Pairs left: 1');

  const rest = all.filter((card) => card !== first && card !== match);
  for (const card of rest) await fireEvent.click(card);
  expect(container.textContent).toContain('passed this memory challenge');
  const continueButton = screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement;
  expect(continueButton.disabled).toBe(false);
  expect((screen.getByRole('button', { name: 'Skip' }) as HTMLButtonElement).disabled).toBe(true);
  const before = session.money;
  await fireEvent.click(continueButton);
  expect(session.money).toBe(before + 25);
  expect(session.player!.money).toBe(before + 25);
  expect(router.path).toBe('/game');
});

test('pairs: running out of clicks lets the player only skip', async () => {
  const { router, session } = prepare({ ...pairs, maxClicks: 2, pairs: 2 });
  const { container } = render(Pairs, {});
  const all = cards(container);
  const other = all.find((card) => typeOf(card) !== typeOf(all[0]))!;
  await fireEvent.click(all[0]);
  await fireEvent.click(other);
  expect(container.textContent).toContain('Your memory is flawed');
  expect((screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement).disabled).toBe(true);
  const before = session.money;
  await fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
  expect(session.money).toBe(before);
  expect(router.path).toBe('/game');
});

test('pairs: more pairs than bot types shows an error', () => {
  prepare({ ...pairs, pairs: 500 });
  render(Pairs, {});
  expect(screen.getByRole('alert').textContent).toBe('Too many pairs');
});

test('pairs: without a scenario the screen returns to the hub', async () => {
  const { router } = prepare(undefined);
  render(Pairs, {});
  await tick();
  expect(router.path).toBe('/game');
});

const conquest: Scenario = { type: 'conquest', reward: 40, width: 4, height: 2 };

function cell(container: HTMLElement, x: number, y: number): HTMLElement {
  return container.querySelectorAll('table.conquest tr')[y].querySelectorAll('td')[x] as HTMLElement;
}

test('conquest: a lost game can only be skipped', async () => {
  const { router, session } = prepare(conquest);
  const { container } = render(Conquest_, {});
  expect(container.textContent).toContain('Pieces player: 3');
  expect(container.querySelectorAll('td.floor-clickable').length).toBeGreaterThan(0);
  await fireEvent.click(cell(container, 1, 0));
  await fireEvent.click(cell(container, 1, 1));
  expect(container.textContent).toContain('shameful');
  expect((screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement).disabled).toBe(true);
  const before = session.money;
  await fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
  expect(session.money).toBe(before);
  expect(router.path).toBe('/game');
});

test('conquest: winning pays the reward', async () => {
  vi.spyOn(Conquest.prototype, 'playAITurn').mockReturnValue(false);
  const { router, session } = prepare(conquest);
  const { container } = render(Conquest_, {});
  await fireEvent.click(cell(container, 1, 0));
  await fireEvent.click(cell(container, 1, 1));
  await fireEvent.click(cell(container, 1, 0));
  await fireEvent.click(cell(container, 2, 0));
  expect(container.textContent).toContain('You have won this conquest');
  const before = session.money;
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(session.money).toBe(before + 40);
  expect(router.path).toBe('/game');
});

const chess: Scenario = { type: 'chess', reward: 30, aiOnBlack: false };

test('chess: the player wins with a scripted opponent and collects the reward', async () => {
  const script: [number, number, number, number][] = [
    [5, 6, 5, 5],
    [6, 6, 6, 4],
  ];
  vi.spyOn(ChessAI.prototype, 'playTurn').mockImplementation((game) => {
    const [fx, fy, tx, ty] = script.shift()!;
    game.movePiece(createPosition(fx, fy), createPosition(tx, ty));
  });
  const { router, session } = prepare(chess);
  const { container } = render(Chess, {});
  const click = async (x: number, y: number) =>
    fireEvent.click(container.querySelectorAll('table.chess tr')[y].querySelectorAll('td')[x]);
  expect(container.querySelectorAll('.robot-small')).toHaveLength(32);
  for (const [x, y] of [[4, 1], [4, 3], [3, 0], [7, 4]]) await click(x, y);
  expect(container.textContent).toContain('Checkmate. Ada is winner.');
  const before = session.money;
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(session.money).toBe(before + 30);
  expect(router.path).toBe('/game');
});

test('chess: a move is answered by the AI and a loss cannot be continued', async () => {
  const script: [number, number, number, number][] = [
    [4, 1, 4, 3],
    [3, 0, 7, 4],
  ];
  vi.spyOn(ChessAI.prototype, 'playTurn').mockImplementation((game) => {
    const [fx, fy, tx, ty] = script.shift()!;
    game.movePiece(createPosition(fx, fy), createPosition(tx, ty));
  });
  const { router, session } = prepare({ ...chess, aiOnBlack: true });
  const { container } = render(Chess, {});
  const click = async (x: number, y: number) =>
    fireEvent.click(container.querySelectorAll('table.chess tr')[y].querySelectorAll('td')[x]);
  await click(5, 6);
  expect(container.querySelectorAll('td.floor-clickable').length).toBeGreaterThan(0);
  await click(5, 5);
  expect(container.querySelectorAll('tr')[3].querySelectorAll('td')[4].querySelector('.robot_enemy, .totter_enemy, [class*="_enemy"]')).toBeTruthy();
  await click(6, 6);
  await click(6, 4);
  expect(container.textContent).toContain('Checkmate. Computer is winner.');
  expect((screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement).disabled).toBe(true);
  const before = session.money;
  await fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
  expect(session.money).toBe(before);
  expect(router.path).toBe('/game');
});

test('victory: draws bots on the canvas and returns to the main menu', async () => {
  vi.useFakeTimers();
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
  const created: HTMLImageElement[] = [];
  vi.stubGlobal(
    'Image',
    class {
      onload?: () => void;
      src = '';
      constructor() {
        created.push(this as unknown as HTMLImageElement);
      }
    },
  );
  const { router } = prepare(undefined);
  render(Victory, {});
  expect(screen.getByText('Victory!')).toBeTruthy();
  await vi.advanceTimersByTimeAsync(500);
  expect(created).toHaveLength(2);
  expect(created[0].src).toMatch(/^img\/.+\.png$/);
  (created[0] as unknown as { onload(): void }).onload();
  expect(drawImage).toHaveBeenCalledOnce();
  cleanup();
  await vi.advanceTimersByTimeAsync(500);
  expect(created).toHaveLength(2);
  vi.unstubAllGlobals();
  render(Victory, {});
  await fireEvent.click(screen.getByRole('button', { name: 'Continue to Main Menu' }));
  expect(router.path).toBe('/');
});

const venture: Scenario = {
  type: 'venture',
  rows: [
    ['wall', 'wall', 'wall', 'wall', 'wall'],
    ['wall', 'player', 'money', 'treasure', 'wall'],
    ['wall', 'wall', 'wall', 'wall', 'wall'],
  ].map((row) => row.map((object) => ({ object }))),
};

test('venture: clicking and arrow keys move the avatar, loot pays and the treasure ends it', async () => {
  vi.useFakeTimers();
  const { router, session } = prepare(venture);
  const { container } = render(Venture, {});
  expect(container.querySelectorAll('td.floor-clickable')).toHaveLength(1);
  expect(screen.getByText('Venture begins')).toBeTruthy();
  const before = session.player!.money;

  await fireEvent.click(container.querySelectorAll('tr')[1].querySelectorAll('td')[2]);
  expect(session.player!.money).toBe(before + 5);
  expect(screen.getByText('+5 tribs')).toBeTruthy();
  await vi.advanceTimersByTimeAsync(2000);
  expect(screen.queryByText('+5 tribs')).toBeNull();

  // Picking up loot does not move the avatar, an arrow key does.
  await fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(container.querySelector('tr:nth-child(2) td:nth-child(3) .robot')).toBeTruthy();
  // The monsters' turn blocks the next move until it has ended.
  await fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(session.player!.money).toBe(before + 5);
  await vi.advanceTimersByTimeAsync(500);
  await fireEvent.keyDown(window, { key: 'x' });
  await fireEvent.keyDown(window, { key: 'ArrowRight' });
  expect(session.player!.money).toBe(before + 55);
  expect(screen.getByText('Treasure!')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Continue Campaign' }));
  expect(router.path).toBe('/game');
});

test('venture: without a scenario the screen returns to the hub', async () => {
  const { router } = prepare(undefined);
  render(Venture, {});
  await tick();
  expect(router.path).toBe('/game');
});

function stubReducedMotion(matches: boolean): void {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches, media: q, addEventListener() {}, removeEventListener() {} }));
}

test('pairs: matched and mismatched cards get pulse classes with scaled durations', async () => {
  vi.unstubAllGlobals();
  prepare({ ...pairs, pairs: 3, maxClicks: 20 });
  const { container } = render(Pairs, {});
  const all = cards(container);
  const first = all[0];
  const other = all.find((card) => typeOf(card) !== typeOf(first))!;
  await fireEvent.click(first);
  await fireEvent.click(other);
  expect(container.querySelectorAll('.mismatch_pulse')).toHaveLength(2);
  expect((container.querySelector('.mismatch_pulse') as HTMLElement).style.getPropertyValue('--fx-ms')).toBe(`${400 * getGameSpeed()}ms`);
  const fresh = cards(container);
  const a = fresh.find((card) => typeOf(card) === typeOf(first) && card !== fresh[0])!;
  await fireEvent.click(fresh.find((card) => card.classList.contains(typeOf(a)))!);
  expect(container.querySelectorAll('.match_pulse, .mismatch_pulse').length).toBeGreaterThan(0);
});

test('pairs: running out of clicks shakes the defeat message', async () => {
  prepare({ ...pairs, maxClicks: 2 });
  const { container } = render(Pairs, {});
  const all = cards(container);
  await fireEvent.click(all[0]);
  await fireEvent.click(all.find((card) => typeOf(card) !== typeOf(all[0]))!);
  expect(container.querySelector('p.defeat-shake')).toBeTruthy();
});

test('conquest: a move marks the placed square and a defeat shakes', async () => {
  prepare(conquest);
  const { container } = render(Conquest_, {});
  await fireEvent.click(cell(container, 1, 0));
  await fireEvent.click(cell(container, 1, 1));
  expect(container.querySelectorAll('.capture_place').length).toBeGreaterThan(0);
  expect((container.querySelector('.capture_place') as HTMLElement).style.getPropertyValue('--fx-ms')).toBe(`${400 * getGameSpeed()}ms`);
  expect(container.querySelector('p.defeat-shake')).toBeTruthy();
});

test('chess: the destination of a move gets a move class, a capture class when it takes a piece', async () => {
  vi.spyOn(ChessAI.prototype, 'playTurn').mockImplementation((game) => {
    game.movePiece(createPosition(3, 1), createPosition(3, 3));
  });
  prepare({ ...chess, aiOnBlack: true });
  const { container } = render(Chess, {});
  const square = (x: number, y: number) => container.querySelectorAll('table.chess tr')[y].querySelectorAll('td')[x];
  const click = async (x: number, y: number) => fireEvent.click(square(x, y));
  await click(4, 6);
  await click(4, 4);
  expect(square(4, 4).querySelector('.chess_move')).toBeTruthy();
  expect(square(3, 3).querySelector('.chess_move')).toBeTruthy();
  vi.mocked(ChessAI.prototype.playTurn).mockImplementation(() => {});
  await click(4, 4);
  await click(3, 3);
  expect(square(3, 3).querySelector('.chess_capture')).toBeTruthy();
});

test('victory: renders confetti, none under reduced motion', () => {
  stubReducedMotion(false);
  setRouter(new Router(memoryLocation('')));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { container, unmount } = render(Victory);
  expect(container.querySelectorAll('.confetti-piece')).toHaveLength(40);
  unmount();
  stubReducedMotion(true);
  const reduced = render(Victory);
  expect(reduced.container.querySelectorAll('.confetti-piece')).toHaveLength(0);
  vi.unstubAllGlobals();
});

test('conquest: durations collapse to zero under reduced motion', async () => {
  stubReducedMotion(true);
  prepare(conquest);
  const { container } = render(Conquest_, {});
  await fireEvent.click(cell(container, 1, 0));
  await fireEvent.click(cell(container, 1, 1));
  expect((container.querySelector('.capture_place') as HTMLElement).style.getPropertyValue('--fx-ms')).toBe('0ms');
  vi.unstubAllGlobals();
});
