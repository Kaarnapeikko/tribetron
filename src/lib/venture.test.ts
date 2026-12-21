import { beforeEach, expect, test } from 'vitest';
import { setLootListener } from './area.svelte';
import { noGraphics } from './robots/graphics';
import { createRobotRegistry } from './robots/registry';
import { Session } from './session.svelte';
import { Venture } from './venture.svelte';
import type { VentureScenario } from './venture.svelte';

const scenario: VentureScenario = {
  type: 'venture',
  rows: [
    ['wall', 'wall', 'wall', 'wall', 'wall', 'wall'],
    ['wall', 'player', 'money', 'toolkit', 'box', 'wall'],
    ['wall', 'floor', 'floor', 'mine', 'treasure', 'wall'],
    ['wall', 'wall', 'wall', 'wall', 'wall', 'wall'],
  ].map((row) => row.map((object) => ({ object }))),
};

let session: Session;
let venture: Venture;

beforeEach(() => {
  session = new Session({ registry: createRobotRegistry({ graphics: noGraphics }) });
  session.startCampaign('Ada', 'Rustbots');
  venture = new Venture(session, session.player!, scenario);
});

/** Plays the monsters' turn to its end, as the screen's interval does. */
function finishMonsters(): void {
  while (venture.stepMonsters()) {
    // keep stepping
  }
}

test('builds the map from the scenario rows', () => {
  expect(venture.map.width).toBe(6);
  expect(venture.map.height).toBe(4);
  expect(venture.playerArea()).toBe(venture.map.getAreaByCoord({ x: 1, y: 1 }));
  expect(venture.monsters.robots).toHaveLength(1);
  expect(venture.map.getAreaByCoord({ x: 0, y: 0 })!.isWall).toBe(true);
  expect(venture.map.getAreaByCoord({ x: 3, y: 2 })!.trap).toBeTruthy();
  expect(venture.message).toBe('Venture begins');
});

test('only areas next to the avatar are clickable', () => {
  const at = (x: number, y: number) => venture.map.getAreaByCoord({ x, y })!;
  expect(venture.isClickable(at(2, 1))).toBe(true);
  expect(venture.isClickable(at(1, 2))).toBe(true);
  expect(venture.isClickable(at(3, 1))).toBe(false);
  expect(venture.isClickable(at(0, 1))).toBe(false);
});

test('moves are ignored for far areas and walls', () => {
  expect(venture.playerMove(3, 1)).toBe(false);
  expect(venture.playerMove(0, 1)).toBe(false);
  expect(venture.playerArea()!.xCoord).toBe(1);
});

test('stepping on money pays and removes it, then the monsters move', () => {
  const before = session.player!.money;
  expect(venture.playerMove(2, 1)).toBe(true);
  expect(session.player!.money).toBe(before + 5);
  expect(venture.message).toBe('+5 tribs');
  expect(venture.map.getAreaByCoord({ x: 2, y: 1 })!.loot).toBeNull();
  expect(venture.monstersTurnPlaying).toBe(true);
  expect(venture.playerMove(1, 2)).toBe(false);
  finishMonsters();
  expect(venture.monstersTurnPlaying).toBe(false);
  expect(venture.playerMove(2, 1)).toBe(true);
  expect(venture.playerArea()!.xCoord).toBe(2);
});

test('the avatar fights an enemy and removes it once destroyed', () => {
  const box = venture.monsters.robots[0];
  const boxArea = venture.map.findAreaWhereBotIs(box)!;
  venture.map.moveBot(venture.playerArea()!, venture.map.getAreaByCoord({ x: boxArea.xCoord - 1, y: boxArea.yCoord }));
  for (let i = 0; i < 50 && !box.destroyed; i++) {
    venture.playerMove(boxArea.xCoord, boxArea.yCoord);
    finishMonsters();
  }
  expect(box.destroyed).toBe(true);
  venture.playerMove(boxArea.xCoord, boxArea.yCoord);
  finishMonsters();
  expect(boxArea.robot).toBeNull();
  expect(venture.monsters.robots).toHaveLength(0);
});

test('picking up the treasure ends the venture without the monsters moving', () => {
  const before = session.player!.money;
  const avatar = session.player!.avatar;
  venture.playerArea()!.setRobot(null);
  venture.map.getAreaByCoord({ x: 3, y: 2 })!.setRobot(avatar);
  expect(venture.playerMove(4, 2)).toBe(false);
  expect(venture.ventureOver).toBe(true);
  expect(venture.monstersTurnPlaying).toBe(false);
  expect(session.player!.money).toBe(before + 50);
  expect(venture.canPlayerMove()).toBe(false);
});

test('maps arrow keys to directions', () => {
  expect(Venture.direction('ArrowLeft')).toEqual([-1, 0]);
  expect(Venture.direction('ArrowDown')).toEqual([0, 1]);
  expect(Venture.direction('a')).toBeUndefined();
});

test('picking up loot notifies the loot listener with that loot', () => {
  const seen: string[] = [];
  setLootListener((loot) => seen.push(loot.cssName));
  try {
    venture.playerMove(2, 1);
  } finally {
    setLootListener(undefined);
  }
  expect(seen).toEqual(['money']);
});
