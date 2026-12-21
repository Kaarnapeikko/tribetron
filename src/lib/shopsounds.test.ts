import { afterEach, beforeEach, expect, test } from 'vitest';
import { setShopListener } from './area.svelte';
import type { ShopEvent } from './area.svelte';
import { noGraphics } from './robots/graphics';
import { createRobotRegistry } from './robots/registry';
import { Session } from './session.svelte';

let session: Session;
let heard: ShopEvent[];

beforeEach(() => {
  heard = [];
  setShopListener((kind) => heard.push(kind));
  session = new Session({ registry: createRobotRegistry({ graphics: noGraphics }) });
  session.startCampaign('Ada', 'Rustbots');
  session.scenario = { type: 'battle', maxRoster: 3 } as unknown as Session['scenario'];
  session.money = 100000;
  session.buyBot(pricedType());
  heard.length = 0;
});

afterEach(() => setShopListener(undefined));

function pricedType(maxPrice = Infinity) {
  const type = session.botTypes.find((t) => (t.price ?? 0) > 0 && (t.price ?? 0) <= maxPrice && (t.levelRequirement ?? 0) <= session.player!.level);
  if (!type) throw new Error('no priced bot type');
  return type;
}

test('buyBot notifies buy on success', () => {
  const type = pricedType();
  session.money = type.price ?? 0;
  session.sellBot(session.player!.team.robots[0]!);
  heard.length = 0;
  session.buyBot(type);
  expect(heard).toEqual(['buy']);
});

test('buyBot notifies noMoney before throwing when it cannot afford', () => {
  const type = pricedType();
  session.sellBot(session.player!.team.robots[0]!);
  session.money = (type.price ?? 0) - 1;
  heard.length = 0;
  expect(() => session.buyBot(type)).toThrow('Can`t afford');
  expect(heard).toEqual(['noMoney']);
});

test('buyBot does not notify for other failures', () => {
  const type = pricedType();
  session.money = 0;
  session.scenario = { type: 'battle', maxRoster: 0 } as unknown as Session['scenario'];
  expect(() => session.buyBot(type)).toThrow('Already at full team size');
  expect(heard).toEqual([]);
});

test('sellBot notifies sell', () => {
  session.sellBot(session.player!.team.robots[0]!);
  expect(heard).toEqual(['sell']);
});

test('repairBot notifies repair when it succeeds', () => {
  const bot = session.player!.team.robots[0]!;
  bot.currentHealth = 1;
  session.money = 100000;
  session.repairBot(bot);
  expect(heard).toEqual(['repair']);
});

test('repairBot notifies noMoney when the player cannot pay, but not at full health', () => {
  const bot = session.player!.team.robots[0]!;
  session.money = 0;
  session.repairBot(bot);
  expect(heard).toEqual([]);
  bot.currentHealth = 1;
  session.repairBot(bot);
  expect(heard).toEqual(['noMoney']);
});
