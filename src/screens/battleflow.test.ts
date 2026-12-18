import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from '../App.svelte';
import { setupArenaBattle } from '../lib/battle.svelte';
import type { BattleSetup } from '../lib/battle.svelte';
import { getLog } from '../lib/battlelog.svelte';
import { noGraphics } from '../lib/robots/graphics';
import { createRobotRegistry } from '../lib/robots/registry';
import { Router, memoryLocation, setRouter } from '../lib/router.svelte';
import { Session, setSession } from '../lib/session.svelte';
import { resetSpeed } from '../lib/settings';
import type { Scenario } from '../lib/types';
import CampaignBattle from '../components/CampaignBattle.svelte';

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

function seedRandom(seed: number): void {
  let state = seed;
  vi.spyOn(Math, 'random').mockImplementation(() => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  });
}

function newSession(extra: Partial<ConstructorParameters<typeof Session>[0]> = {}): Session {
  return new Session({ registry: createRobotRegistry({ graphics: noGraphics }), ...extra });
}

/** A campaign player with two hunters, in front of a battle against two boxes. */
function prepare() {
  const router = new Router(memoryLocation('#/'));
  const session = newSession();
  setRouter(router);
  setSession(session);
  session.startCampaign('Ada', 'Rustbots');
  const hunter = session.findBotType('hunter')!;
  session.player!.team.addBot(session.createRobot(hunter));
  session.player!.team.addBot(session.createRobot(hunter));
  session.scenario = arena;
  return { router, session };
}

function renderBattle(level = 1) {
  const context = prepare();
  context.session.player!.level = level;
  let captured: BattleSetup | undefined;
  const { container } = render(CampaignBattle, {
    setup: (s, p, sc) => (captured = setupArenaBattle(s, p, sc)),
  });
  return { ...context, container, setup: () => captured! };
}

beforeEach(() => {
  seedRandom(42);
  vi.useFakeTimers();
  getLog().reset();
  resetSpeed();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  setRouter(undefined);
  setSession(undefined);
  resetSpeed();
});

function button(name: RegExp | string): HTMLButtonElement {
  return screen.getByRole('button', { name }) as HTMLButtonElement;
}

function enemyCell(container: HTMLElement): HTMLElement {
  return [...container.querySelectorAll('td')].find(
    (td) => td.querySelector('.robot.box_enemy') && !td.querySelector('.broken'),
  )!;
}

test('selecting an ability marks it pressed and highlights only the cells it can target', async () => {
  const { container } = renderBattle();
  expect(container.querySelectorAll('td.touchable')).toHaveLength(0);
  await fireEvent.click(button(/Attack/));
  expect(button(/Attack/).getAttribute('aria-pressed')).toBe('true');
  expect(container.querySelectorAll('td.touchable')).toHaveLength(4);
  await fireEvent.click(button(/Repair/));
  expect(button(/Attack/).getAttribute('aria-pressed')).toBe('false');
  expect(button(/Repair/).getAttribute('aria-pressed')).toBe('true');
  expect(container.querySelectorAll('td.touchable')).toHaveLength(0);
});

test('repair heals a damaged own bot through a click on the board and ends the player turn', async () => {
  const { container, setup } = renderBattle();
  const bot = setup().battle.team.robots[0];
  bot.currentHealth = 1;
  await fireEvent.click(button(/Repair/));
  const cells = [...container.querySelectorAll('td.touchable')];
  expect(cells).toHaveLength(1);
  await fireEvent.click(cells[0]);
  expect(bot.currentHealth).toBeGreaterThan(1);
  expect(button(/Attack/).disabled).toBe(true);
});

test('attack damages the clicked enemy and an impossible target does nothing', async () => {
  const { container, setup } = renderBattle();
  const enemy = setup().battle.enemyTeam.robots[0];
  const full = enemy.currentHealth;
  await fireEvent.click(button(/Attack/));
  const empty = [...container.querySelectorAll('td')].find((td) => !td.querySelector('.robot'))!;
  await fireEvent.click(empty);
  expect(getLog().log).toHaveLength(0);
  expect(button(/Attack/).disabled).toBe(false);

  const target = [...container.querySelectorAll('td')].find((td) => td.querySelector('.robot.box_enemy'))!;
  await fireEvent.click(target);
  const damaged = setup().battle.enemyTeam.robots.some((bot) => bot.currentHealth < full);
  expect(damaged).toBe(true);
  expect(button(/Attack/).disabled).toBe(true);
});

test('abilities and the board are locked while the enemy turn plays out', async () => {
  const { container } = renderBattle();
  await fireEvent.click(button(/Attack/));
  await fireEvent.click(enemyCell(container));
  expect(button(/Repair/).disabled).toBe(true);
  expect(container.querySelectorAll('td.touchable')).toHaveLength(0);
  await vi.advanceTimersByTimeAsync(150 * 8);
  await tick();
  expect(button(/Repair/).disabled).toBe(false);
});

test('stun is only offered from level 3 and goes on cooldown after use', async () => {
  const { container, setup } = renderBattle(3);
  setup();
  const stunButton = () => screen.queryByRole('button', { name: /Stun/ }) as HTMLButtonElement | null;
  expect(stunButton()).toBeTruthy();
  await fireEvent.click(stunButton()!);
  await fireEvent.click(enemyCell(container));
  await vi.advanceTimersByTimeAsync(150 * 8);
  await tick();
  expect(stunButton()!.disabled).toBe(true);
});

test('a lost battle pays no reward, keeps the bots and leads to the main menu', async () => {
  const { router, session, container, setup } = renderBattle();
  const { battle } = setup();
  battle.team.robots.forEach((bot) => (bot.destroyed = true));
  const moneyBefore = session.money;
  await fireEvent.click(button(/Attack/));
  await fireEvent.click(enemyCell(container));
  expect(screen.getByText('Game Over!')).toBeTruthy();
  expect(container.textContent).toContain('Ada has been defeated from campaign.');
  expect(container.textContent).not.toContain('earned reward');
  expect(screen.queryByRole('button', { name: 'Continue Campaign' })).toBeNull();
  await fireEvent.click(button('Continue to Main Menu'));
  expect(router.path).toBe('/');
  expect(session.money).toBe(moneyBefore);
});

test('campaign flow leads from the game hub through the shop into a battle', async () => {
  const location = memoryLocation('#/player');
  const router = new Router(location);
  const session = newSession({
    loadCampaignData: () => Promise.resolve({ scenarios: ['one'] }),
    loadScenario: () => Promise.resolve({ ...arena, levelup: true }),
  });
  render(App, { router, session });
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await fireEvent.click(await screen.findByRole('button', { name: 'Ok' }));
  await screen.findByText('Next battle');
  expect(screen.getByText('Rustbuckets')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Shop' }));
  const toBattle = (await screen.findByRole('button', { name: 'To Battle' })) as HTMLButtonElement;
  expect(toBattle.disabled).toBe(true);
  await fireEvent.click(await screen.findByRole('button', { name: 'Buy box' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Buy box' }));
  expect(toBattle.disabled).toBe(false);
  await fireEvent.click(toBattle);
  expect(router.path).toBe('/battle');
  expect(await screen.findByText('Round 1/30')).toBeTruthy();
  expect(document.querySelectorAll('.robot.box')).toHaveLength(2);
  expect(document.querySelectorAll('.robot.box_enemy')).toHaveLength(2);
});
