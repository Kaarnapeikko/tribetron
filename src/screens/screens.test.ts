import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import App from '../App.svelte';
import { SAVENAME_PLAYER } from '../lib/saveload';
import { noGraphics } from '../lib/robots/graphics';
import { createRobotRegistry } from '../lib/robots/registry';
import { Router, memoryLocation, setRouter } from '../lib/router.svelte';
import { Session, setSession } from '../lib/session.svelte';
import { getGameSpeed } from '../lib/settings';
import { getPlayer } from '../lib/player';
import type { Scenario } from '../lib/types';

const arena: Scenario = {
  type: 'arena',
  reward: 15,
  areaWidth: 8,
  areaHeight: 5,
  maxRoster: 2,
  rounds: 30,
  rosterOpponent: ['hunter', 'box'],
  opponentTeamName: 'Rustbuckets',
  levelup: true,
};

function setup(hash = '#/') {
  const location = memoryLocation(hash);
  const router = new Router(location);
  const loadScenario = vi.fn(() => Promise.resolve(arena));
  const session = new Session({
    registry: createRobotRegistry({ graphics: noGraphics }),
    loadCampaignData: () => Promise.resolve({ scenarios: ['one', 'two'] }),
    loadScenario,
  });
  render(App, { router, session });
  return { router, session, location, loadScenario };
}

async function startCampaign() {
  const ctx = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  await fireEvent.click(screen.getByRole('button', { name: 'Ok' }));
  await screen.findByText('Next battle');
  return ctx;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  setRouter(undefined);
  setSession(undefined);
});

test.each([
  ['#/', 'New Campaign'],
  ['#/player', 'Player name'],
  ['#/help', 'Help'],
])('route %s renders its screen', (hash, text) => {
  setup(hash);
  expect(screen.getAllByText(text).length).toBeGreaterThan(0);
});

test('unknown hash redirects to main', () => {
  const { router } = setup('#/nope');
  expect(router.path).toBe('/');
  expect(screen.getByRole('button', { name: 'New Campaign' })).toBeTruthy();
});

test.each(['pairs', 'venture', 'conquest', 'chess'])('mini-game route %s without a player goes back to main', async (name) => {
  const { router } = setup('#/' + name);
  await waitFor(() => expect(router.path).toBe('/'));
});

test('victory route renders the victory screen', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  setup('#/victory');
  expect(screen.getByText('Victory!')).toBeTruthy();
});

test('hub routes without a player go back to main', async () => {
  const { router } = setup('#/game');
  await waitFor(() => expect(router.path).toBe('/'));
});

test('new campaign needs names and opens the hub with a level up', async () => {
  setup('#/player');
  const name = screen.getByLabelText('Player name');
  await fireEvent.input(name, { target: { value: '  ' } });
  expect((screen.getByRole('button', { name: 'Continue' }) as HTMLButtonElement).disabled).toBe(true);
  await fireEvent.input(name, { target: { value: 'Ada' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(await screen.findByText('Level up!')).toBeTruthy();
  expect(getPlayer()?.level).toBe(2);
  expect(screen.getByText('New level: 2')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Ok' }));
  expect(await screen.findByText('Player: Ada')).toBeTruthy();
  expect(screen.getByText('Reward: 15 tribs')).toBeTruthy();
  expect(screen.getByText('Rustbuckets')).toBeTruthy();
  expect(getPlayer()?.level).toBe(2);
});

test('returning to the hub from a modal screen does not level up or advance again', async () => {
  const { router, loadScenario } = await startCampaign();
  router.navigate('/botinfo', { type: 'hunter' });
  await fireEvent.click(await screen.findByRole('button', { name: 'Ok' }));
  await screen.findByText('Next battle');
  expect(getPlayer()?.level).toBe(2);
  expect(loadScenario).toHaveBeenCalledTimes(1);
});

test('bot info shows details of the right-clicked bot type', async () => {
  const { router } = setup('#/botinfo?type=hunter');
  expect(screen.getByText('Hunter')).toBeTruthy();
  expect(screen.getByText('Price: 10')).toBeTruthy();
  expect(router.path).toBe('/botinfo');
});

test('shop buy and sell change money and roster', async () => {
  const { session, router } = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  await fireEvent.click(screen.getByRole('button', { name: 'Ok' }));
  await screen.findByText('Next battle');
  session.money = 30;
  getPlayer()!.money = 30;
  router.navigate('/shop');
  await fireEvent.click(await screen.findByRole('button', { name: 'Buy hunter' }));
  expect(session.money).toBe(20);
  expect(getPlayer()?.team.robots).toHaveLength(1);
  expect(screen.getByText('Money: 20 tribs')).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: 'Buy hunter' }));
  expect(getPlayer()?.team.robots).toHaveLength(2);
  expect((screen.getByRole('button', { name: 'To Battle' }) as HTMLButtonElement).disabled).toBe(false);
  await fireEvent.click(screen.getByRole('button', { name: 'Buy hunter' }));
  expect(screen.getByRole('alert').textContent).toBe('Already at full team size');
  expect(getPlayer()?.team.robots).toHaveLength(2);

  const bot = getPlayer()!.team.robots[0];
  bot.currentHealth = 5;
  router.navigate('/sellorrepair', { bot: '0' });
  expect(await screen.findByRole('button', { name: /Repair \(5\)/ })).toBeTruthy();
  await fireEvent.click(screen.getByRole('button', { name: /Sell \(4\)/ }));
  expect(router.path).toBe('/shop');
  expect(getPlayer()?.team.robots).toHaveLength(1);
  expect(session.money).toBe(10 + 4);
});

test('shop rejects bots the player cannot afford', async () => {
  const { router } = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  router.navigate('/shop');
  await fireEvent.click(await screen.findByRole('button', { name: 'Buy hunter' }));
  expect(screen.getByRole('alert').textContent).toBe('Can`t afford');
  expect(getPlayer()?.team.robots).toHaveLength(0);
});

test('shop hides unavailable bots until requested', async () => {
  const { router } = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  router.navigate('/shop');
  await screen.findByRole('button', { name: 'Buy hunter' });
  const before = screen.getAllByRole('button', { name: /^Buy / }).length;
  await fireEvent.click(screen.getByLabelText('Show unavailable'));
  expect(screen.getAllByRole('button', { name: /^Buy / }).length).toBeGreaterThan(before);
});

test('repair costs money and restores health', async () => {
  const { session, router } = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  session.money = 20;
  getPlayer()!.money = 20;
  router.navigate('/shop');
  await fireEvent.click(await screen.findByRole('button', { name: 'Buy hunter' }));
  const bot = getPlayer()!.team.robots[0];
  bot.currentHealth = 5;
  router.navigate('/sellorrepair', { bot: '0' });
  await fireEvent.click(await screen.findByRole('button', { name: /Repair \(5\)/ }));
  expect(bot.currentHealth).toBe(10);
  expect(session.money).toBe(5);
});

test('save then load game from main', async () => {
  const { router } = await startCampaign();
  await fireEvent.click(await screen.findByRole('button', { name: 'Save Game' }));
  expect(localStorage.getItem(SAVENAME_PLAYER)).toContain('Thunder');
  router.navigate('/');
  const load = (await screen.findByRole('button', { name: 'Load Game' })) as HTMLButtonElement;
  expect(load.disabled).toBe(false);
  await fireEvent.click(load);
  expect(await screen.findByText('Player: Thunder')).toBeTruthy();
  expect(router.path).toBe('/game');
});

test('load game is disabled without a save', () => {
  setup('#/');
  expect((screen.getByRole('button', { name: 'Load Game' }) as HTMLButtonElement).disabled).toBe(true);
});

test('music toggle swaps the icon', async () => {
  const play = vi.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi.spyOn(window.HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  setup('#/');
  const button = screen.getByRole('button', { name: 'Toggle music' });
  const icon = button.querySelector('img')!;
  expect(icon.getAttribute('src')).toBe('img/soundOn.png');
  await fireEvent.click(button);
  expect(play).toHaveBeenCalled();
  expect(icon.getAttribute('src')).toBe('img/soundOff.png');
  await fireEvent.click(button);
  expect(pause).toHaveBeenCalled();
  expect(icon.getAttribute('src')).toBe('img/soundOn.png');
});

test('sound effects toggle is off by default and independent of music', async () => {
  setup('#/');
  const button = screen.getByRole('button', { name: 'Toggle sound effects' });
  expect(button.getAttribute('aria-pressed')).toBe('false');
  await fireEvent.click(button);
  expect(button.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('button', { name: 'Toggle music' }).getAttribute('aria-pressed')).toBe('false');
});

test('right click on an enemy bot opens its info without the browser menu', async () => {
  const { router } = await startCampaign();
  const bot = document.querySelector('[aria-label="hunter"]')!;
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
  bot.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(router.path).toBe('/botinfo');
  expect(router.params.type).toBe('hunter');
});

test('sell shows a brief cue before returning to the shop when motion is allowed', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const { router, session } = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  await fireEvent.click(screen.getByRole('button', { name: 'Ok' }));
  await screen.findByText('Next battle');
  session.money = 30;
  getPlayer()!.money = 30;
  router.navigate('/shop');
  await fireEvent.click(await screen.findByRole('button', { name: 'Buy hunter' }));
  router.navigate('/sellorrepair', { bot: '0' });
  await fireEvent.click(await screen.findByRole('button', { name: /^Sell \(/ }));
  expect(router.path).toBe('/sellorrepair');
  await waitFor(() => expect(document.querySelector('.repair-shop.sold')).toBeTruthy());
  await waitFor(() => expect(router.path).toBe('/shop'));
});

async function openSellOrRepairWithMotion() {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const ctx = setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  await screen.findByText('Level up!');
  await fireEvent.click(screen.getByRole('button', { name: 'Ok' }));
  await screen.findByText('Next battle');
  ctx.session.money = 30;
  getPlayer()!.money = 30;
  ctx.router.navigate('/shop');
  await fireEvent.click(await screen.findByRole('button', { name: 'Buy hunter' }));
  ctx.router.navigate('/sellorrepair', { bot: '0' });
  return ctx;
}

test('a second click on Sell during the cue does not pay twice', async () => {
  const { router, session } = await openSellOrRepairWithMotion();
  const sell = await screen.findByRole('button', { name: /^Sell \(/ });
  await fireEvent.click(sell);
  const moneyAfterFirst = session.money;
  await fireEvent.click(sell);
  expect(session.money).toBe(moneyAfterFirst);
  expect((sell as HTMLButtonElement).disabled).toBe(true);
  await waitFor(() => expect(router.path).toBe('/shop'));
  expect(session.money).toBe(moneyAfterFirst);
});

test('leaving during the sell cue is not overridden by the delayed navigation', async () => {
  const { router } = await openSellOrRepairWithMotion();
  await fireEvent.click(await screen.findByRole('button', { name: /^Sell \(/ }));
  router.navigate('/help');
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(router.path).toBe('/help');
});

test('the old dialog is removed immediately when the route changes', async () => {
  const { router } = await openSellOrRepairWithMotion();
  await screen.findByRole('dialog', { name: 'Sell or repair' });
  router.navigate('/help');
  await screen.findByText('Help');
  expect(screen.queryByRole('dialog', { name: 'Sell or repair' })).toBeNull();
});

test('shop money display counts toward the new balance when motion is allowed', async () => {
  const { router, session } = await openSellOrRepairWithMotion();
  router.navigate('/shop');
  const money = await waitFor(() => {
    const el = document.querySelector('.money');
    expect(el).toBeTruthy();
    return el as Element;
  });
  const start = session.money;
  session.money = start + 40;
  await waitFor(() => expect(money.classList.contains('money-up')).toBe(true));
  await waitFor(() => expect(money.textContent).toContain(`Money: ${start + 40}`));
  await waitFor(() => expect(money.classList.contains('money-up')).toBe(false));
});

test('the hub shows campaign progress and the level up animates its heading', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const { session } = await startCampaign();
  const bar = await screen.findByRole('progressbar', { name: 'Campaign progress' });
  expect(bar.getAttribute('aria-valuemax')).toBe('2');
  expect(bar.getAttribute('aria-valuenow')).toBe('0');
  const fill = bar.firstElementChild as HTMLElement;
  expect(fill.style.transitionDuration).toBe(`${600 * getGameSpeed()}ms`);
  await waitFor(() => expect(fill.style.width).toBe('0%'));
  session.campaign!.advanceCampaign();
  session.scenario = { ...arena };
  await waitFor(() => expect(fill.style.width).toBe('50%'));
});

test('the level up screen animates the heading', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  setup('#/player');
  await fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
  const heading = await screen.findByText('Level up!');
  expect(heading.className).toContain('levelup-glow');
  expect(heading.style.getPropertyValue('--fx-ms')).toBe(`${900 * getGameSpeed()}ms`);
});
