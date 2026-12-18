import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import BattleBoard from '../components/BattleBoard.svelte';
import CampaignBattle from '../components/CampaignBattle.svelte';
import { createMap } from '../lib/area.svelte';
import { setupArenaBattle } from '../lib/battle.svelte';
import type { BattleSetup } from '../lib/battle.svelte';
import { getLog } from '../lib/battlelog.svelte';
import { createGraphics } from '../lib/graphics';
import { noGraphics } from '../lib/robots/graphics';
import { createRobotRegistry } from '../lib/robots/registry';
import { Router, memoryLocation, setRouter } from '../lib/router.svelte';
import { Session, setSession } from '../lib/session.svelte';
import { resetSpeed } from '../lib/settings';
import { createTeam } from '../lib/team';
import type { Scenario } from '../lib/types';
import Battle from './Battle.svelte';
import CustomBattle from './CustomBattle.svelte';
import Rumble from './Rumble.svelte';

const arena: Scenario = {
  type: 'arena',
  reward: 15,
  areaWidth: 8,
  areaHeight: 5,
  maxRoster: 2,
  rounds: 30,
  rosterOpponent: ['box', 'box'],
  opponentTeamName: 'Rustbuckets',
  opponent: 'NPE',
};

const custom: Scenario = {
  type: 'battle',
  reward: 20,
  maxRoster: 2,
  rounds: 30,
  opponentTeamName: 'Walls',
  opponent: 'NPE',
  rows: [
    ['wall', 'wall', 'wall', 'wall', 'wall', 'wall'],
    ['wall', 'floor', 'floor', 'floor', 'box', 'wall'],
    ['wall', 'floor', 'mine', 'floor', 'box', 'wall'],
    ['wall', 'wall', 'wall', 'wall', 'wall', 'wall'],
  ].map((row) => row.map((object) => ({ object }))),
};

function prepare(scenario?: Scenario) {
  const router = new Router(memoryLocation('#/'));
  const session = new Session({ registry: createRobotRegistry({ graphics: noGraphics }) });
  setRouter(router);
  setSession(session);
  session.startCampaign('Ada', 'Rustbots');
  const hunter = session.findBotType('hunter')!;
  session.player!.team.addBot(session.createRobot(hunter));
  session.player!.team.addBot(session.createRobot(session.findBotType('hunter')!));
  session.scenario = scenario;
  return { router, session };
}

/** Seeded random numbers so the random maps and teams of these tests are the same on every run. */
function seedRandom(seed: number): void {
  let state = seed;
  vi.spyOn(Math, 'random').mockImplementation(() => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  });
}

beforeEach(() => {
  seedRandom(42);
  vi.useFakeTimers();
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

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms);
  await tick();
}

function attackButton(): HTMLButtonElement {
  return screen.getByRole('button', { name: /Attack/ }) as HTMLButtonElement;
}

async function attackFirstEnemy(container: HTMLElement): Promise<void> {
  await fireEvent.click(attackButton());
  const cell = [...container.querySelectorAll('td')].find(
    (td) => td.querySelector('.robot.box_enemy') && !td.querySelector('.broken'),
  )!;
  await fireEvent.click(cell);
}

test('battle renders the board, teams and round counter', () => {
  const { router } = prepare(arena);
  const view = render(Battle, {});
  expect(view.container.querySelectorAll('table.game tr')).toHaveLength(5);
  expect(view.container.querySelectorAll('.robot')).toHaveLength(4);
  expect(screen.getByText('Round 1/30')).toBeTruthy();
  expect(screen.getByText('Rustbuckets')).toBeTruthy();
  expect(router.path).toBe('/');
});

test('battle without a player returns to the main menu', async () => {
  const router = new Router(memoryLocation('#/battle'));
  setRouter(router);
  setSession(new Session({ registry: createRobotRegistry({ graphics: noGraphics }) }));
  render(Battle, {});
  await tick();
  expect(router.path).toBe('/');
});

test('player action starts auto-play that ends with the round', async () => {
  prepare(arena);
  const { container } = render(Battle, {});
  await attackFirstEnemy(container);
  expect(attackButton().disabled).toBe(true);
  expect(getLog().log.length).toBeGreaterThan(0);
  const before = getLog().log.length;
  await advance(149);
  expect(getLog().log.length).toBe(before);
  await advance(1);
  expect(getLog().log.length).toBeGreaterThan(before);
  await advance(150 * 6);
  expect(screen.getByText('Round 2/30')).toBeTruthy();
  expect(attackButton().disabled).toBe(false);
  const after = getLog().log.length;
  await advance(5000);
  expect(getLog().log.length).toBe(after);
});

test('speed buttons change the auto-play interval', async () => {
  prepare(arena);
  const { container } = render(Battle, {});
  await fireEvent.click(screen.getByRole('button', { name: '- Speed' }));
  await attackFirstEnemy(container);
  const before = getLog().log.length;
  await advance(199);
  expect(getLog().log.length).toBe(before);
  await advance(1);
  expect(getLog().log.length).toBeGreaterThan(before);
});

test('speed buttons are disabled at the ends of the range', async () => {
  prepare(arena);
  render(Battle, {});
  const slower = screen.getByRole('button', { name: '- Speed' }) as HTMLButtonElement;
  await fireEvent.click(slower);
  await fireEvent.click(slower);
  expect(slower.disabled).toBe(true);
});

test('round limit ends the battle with a draw and a way back to the main menu', async () => {
  const { router } = prepare({ ...arena, rounds: 2 });
  const { container } = render(Battle, {});
  await attackFirstEnemy(container);
  await advance(150 * 6);
  expect(screen.getByText('Game Over!')).toBeTruthy();
  expect(container.textContent).toContain('Battle ended in a draw.');
  expect(attackButton().disabled).toBe(true);
  await fireEvent.click(screen.getByRole('button', { name: 'Continue to Main Menu' }));
  expect(router.path).toBe('/');
});

test('winning pays the reward, removes destroyed bots and returns to the hub', async () => {
  const { router, session } = prepare(arena);
  let captured: BattleSetup | undefined;
  const { container } = render(CampaignBattle, {
    setup: (s, p, sc) => (captured = setupArenaBattle(s, p, sc)),
  });
  const enemies = captured!.battle.enemyTeam.robots;
  enemies[1].destroyed = true;
  enemies[0].currentHealth = 1;
  const own = captured!.battle.team.robots;
  own[1].destroyed = true;
  await attackFirstEnemy(container);
  expect(screen.getByText('Game Over!')).toBeTruthy();
  expect(container.textContent).toContain('Rustbots are victorious!');
  const moneyBefore = session.money;
  await fireEvent.click(screen.getByRole('button', { name: 'Continue Campaign' }));
  expect(session.money).toBe(moneyBefore + 15);
  expect(session.player!.money).toBe(moneyBefore + 15);
  expect(session.player!.team.robots).toHaveLength(1);
  expect(router.path).toBe('/game');
});

test('timers are disposed when the battle screen is destroyed', async () => {
  prepare(arena);
  const { container } = render(Battle, {});
  await attackFirstEnemy(container);
  cleanup();
  await advance(1000);
  const after = getLog().log.length;
  await advance(5000);
  expect(getLog().log.length).toBe(after);
});

test('custom battle builds the map from the scenario rows', () => {
  prepare(custom);
  const { container } = render(CustomBattle, {});
  expect(container.querySelectorAll('table.game tr')).toHaveLength(4);
  expect(container.querySelectorAll('td.wall')).toHaveLength(16);
  expect(container.querySelectorAll('.robot.box_enemy')).toHaveLength(2);
  expect(container.querySelectorAll('.trap.mine')).toHaveLength(1);
  expect(container.querySelectorAll('.robot.hunter')).toHaveLength(2);
});

test('tactics phase lets the player place bots on the left side', async () => {
  const { session } = prepare(arena);
  session.player!.tactics = true;
  const { container } = render(Battle, {});
  expect(screen.getByText('Tactics phase')).toBeTruthy();
  expect(container.querySelectorAll('.robot.hunter')).toHaveLength(0);
  const cells = [...container.querySelectorAll('tr')[2].querySelectorAll('td')];
  await fireEvent.click(cells[1]);
  await fireEvent.click(cells[2]);
  expect(container.querySelectorAll('.robot.hunter')).toHaveLength(2);
  expect(screen.queryByText('Tactics phase')).toBeNull();
});

test('rumble validates the map options before it starts', async () => {
  prepare();
  const { container } = render(Rumble, {});
  await fireEvent.click(screen.getByRole('button', { name: 'Show Map Options' }));
  const narrower = screen.getByRole('button', { name: 'Decrease Map width' });
  for (let i = 0; i < 10; i++) await fireEvent.click(narrower);
  expect(screen.getByRole('spinbutton', { name: 'Map width' }).textContent).toBe('5');
  await fireEvent.click(screen.getByRole('button', { name: 'New Game' }));
  expect(container.textContent).toContain('Map is too small for robots and traps.');
  expect(container.querySelector('table.game')).toBeNull();
});

test('rumble plays turn by turn, by round and with auto-play at the chosen speed', async () => {
  prepare();
  const { container } = render(Rumble, {});
  await fireEvent.click(screen.getByRole('button', { name: 'New Game' }));
  expect(container.querySelectorAll('table.game tr')).toHaveLength(10);
  expect(getLog().log.at(-1)).toBe('Battle started\n');
  expect(screen.getByText('1/25')).toBeTruthy();

  await fireEvent.click(screen.getByRole('button', { name: 'Next turn' }));
  expect(getLog().log.some((line) => line.startsWith('Turn of'))).toBe(true);

  await fireEvent.click(screen.getByRole('button', { name: 'Full turn' }));
  expect(screen.getByText(/^[2-9]\/25$|^1\d\/25$/)).toBeTruthy();

  await fireEvent.click(screen.getByRole('button', { name: '- Speed' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
  const before = getLog().log.length;
  await advance(199);
  expect(getLog().log.length).toBe(before);
  await advance(1);
  expect(getLog().log.length).toBeGreaterThan(before);

  await fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  const paused = getLog().log.length;
  await advance(2000);
  expect(getLog().log.length).toBe(paused);
});

test('rumble ends at the round limit and disposes its timer on destroy', async () => {
  prepare();
  const { container } = render(Rumble, {});
  await fireEvent.click(screen.getByRole('button', { name: 'New Game' }));
  const next = screen.getByRole('button', { name: 'Full turn' }) as HTMLButtonElement;
  for (let i = 0; i < 40 && !next.disabled; i++) await fireEvent.click(next);
  expect(next.disabled).toBe(true);
  expect(screen.getByText('Game Over!')).toBeTruthy();
  expect(container.querySelector('table.game')).toBeTruthy();

  await fireEvent.click(screen.getByRole('button', { name: 'New Game' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Play' }));
  cleanup();
  await advance(1000);
  const after = getLog().log.length;
  await advance(5000);
  expect(getLog().log.length).toBe(after);
});

test('rumble shows and hides the battle log', async () => {
  prepare();
  render(Rumble, {});
  await fireEvent.click(screen.getByRole('button', { name: 'New Game' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Show log' }));
  expect((screen.getByLabelText('Battle log') as HTMLTextAreaElement).value).toContain('Battle started');
  await fireEvent.click(screen.getByRole('button', { name: 'Hide log' }));
  expect(screen.queryByLabelText('Battle log')).toBeNull();
});

test('battle board marks possible actions and reports clicks', async () => {
  const session = new Session({ registry: createRobotRegistry({ graphics: noGraphics }) });
  const map = createMap(4, 3);
  const bot = session.createRobot(session.findBotType('hunter')!);
  createTeam('Reds', [bot], true);
  map.getAreaByCoord({ x: 1, y: 1 })!.setRobot(bot);
  const clicked = vi.fn();
  const { container } = render(BattleBoard, {
    map,
    actionPossible: (area) => area.robot === bot,
    onAreaClick: clicked,
  });
  expect(container.querySelectorAll('td')).toHaveLength(12);
  expect(container.querySelectorAll('td.touchable')).toHaveLength(1);
  expect(container.querySelector('.robot.hunter_enemy')).toBeTruthy();
  await fireEvent.click(container.querySelector('td.touchable')!);
  expect(clicked).toHaveBeenCalledWith(map.getAreaByCoord({ x: 1, y: 1 }));
});

test('laser beam is drawn over the board and removed after a delay', () => {
  const map = createMap(4, 3);
  render(BattleBoard, { map });
  const timers: (() => void)[] = [];
  const graphics = createGraphics((callback) => timers.push(callback));
  graphics.drawLazer(map.getAreaByCoord({ x: 1, y: 1 })!, map.getAreaByCoord({ x: 3, y: 1 })!);
  expect(document.querySelectorAll('div.lazer-beam')).toHaveLength(1);
  timers.forEach((callback) => callback());
  expect(document.querySelectorAll('div.lazer-beam')).toHaveLength(0);
});

test('a failing robot turn is reported and the battle goes on', () => {
  const { session } = prepare(arena);
  const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const { battle } = setupArenaBattle(session, session.player!, arena);
  const first = battle.gameState.robotQueue[0] as unknown as { takeTurn: () => void };
  first.takeTurn = () => {
    throw new Error('broken turn');
  };
  battle.step();
  expect(errors).toHaveBeenCalledOnce();
  expect(battle.gameState.robotTurn).toBe(1);
  battle.step();
  expect(battle.tick).toBe(2);
  errors.mockRestore();
});
