import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { createCoord, createMap, markAppearance } from '../lib/area.svelte';
import { getLog } from '../lib/battlelog.svelte';
import { noGraphics } from '../lib/robots/graphics';
import { createRobotRegistry } from '../lib/robots/registry';
import { createTeam } from '../lib/team';
import type { Robot } from '../lib/robots/robot.svelte';
import BattleBoard from './BattleBoard.svelte';
import sassSource from '../tribetron.sass?raw';

afterEach(() => vi.restoreAllMocks());

function setup() {
  getLog().reset();
  const registry = createRobotRegistry({ graphics: noGraphics, scheduler: () => undefined });
  const map = createMap(6, 3);
  const bot = registry.createRobotUsingTypeName('hunter');
  map.tryToPlaceRobot(bot, createCoord(1, 1));
  createTeam('team', [bot], false);
  // Lay the cells out 50px apart so a robot's position follows its cell.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const cell = this.closest('td');
    const left = cell ? (cell as HTMLTableCellElement).cellIndex * 50 : 0;
    return { left, top: 0, right: left, bottom: 0, width: 50, height: 50, x: left, y: 0, toJSON: () => ({}) };
  });
  return { map, bot };
}

test('a robot is not animated on first render', async () => {
  const { map } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  const robot = container.querySelector<HTMLElement>('.robot');
  expect(robot?.style.transition).toBe('');
  expect(robot?.style.getPropertyValue('translate')).toBe('');
});

test('a robot that moves to another cell transitions from its old position', async () => {
  const { map, bot } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  const from = map.getAreaByCoord(createCoord(1, 1))!;
  const to = map.getAreaByCoord(createCoord(4, 1))!;
  from.setRobot(null);
  to.setRobot(bot);
  await tick();
  const robot = container.querySelector<HTMLElement>('.robot');
  expect(robot?.closest('td')?.cellIndex).toBe(4);
  expect(robot?.style.transition).toContain('translate');
  expect(robot?.style.getPropertyValue('translate')).toMatch(/^0px/);
});

function moveBot(map: ReturnType<typeof setup>['map'], bot: ReturnType<typeof setup>['bot']) {
  map.getAreaByCoord(createCoord(1, 1))!.setRobot(null);
  map.getAreaByCoord(createCoord(4, 1))!.setRobot(bot);
}

test('the glide starts at the old position (offset -150px) and overlays follow the robot', async () => {
  const { map, bot } = setup();
  bot.shield = 1;
  const { container } = render(BattleBoard, { map });
  await tick();
  // Capture the inverse offset at mount, before the transition target is applied.
  const offsets: string[] = [];
  const set = CSSStyleDeclaration.prototype.setProperty;
  vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty').mockImplementation(function (this: CSSStyleDeclaration, n, v, p) {
    if (n === 'translate') offsets.push(v as string);
    return set.call(this, n, v, p);
  });
  moveBot(map, bot);
  await tick();
  expect(offsets).toContain('-150px 0px');
  expect(container.querySelector<HTMLElement>('.shield')?.style.transition).toContain('translate');
});

test('an overlay appearing without a move does not glide', async () => {
  const { map, bot } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  moveBot(map, bot);
  await tick();
  bot.shield = 2;
  await tick();
  const shield = container.querySelector<HTMLElement>('.shield');
  expect(shield).not.toBeNull();
  expect(shield?.style.transition).toBe('');
  expect(shield?.style.getPropertyValue('translate')).toBe('');
});

test('a destroyed robot and its broken overlay do not glide when moved', async () => {
  const { map, bot } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  bot.destroyed = true;
  await tick();
  moveBot(map, bot);
  await tick();
  const robot = container.querySelector<HTMLElement>('.robot_destroyed');
  expect(robot?.closest('td')?.cellIndex).toBe(4);
  expect(robot?.style.transition).toBe('');
  expect(robot?.style.getPropertyValue('translate')).toBe('');
  const broken = container.querySelector<HTMLElement>('.broken');
  expect(broken?.style.transition).toBe('');
  expect(broken?.style.getPropertyValue('translate')).toBe('');
});

test('no glide with reduced motion', async () => {
  const { map, bot } = setup();
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));
  const { container } = render(BattleBoard, { map });
  await tick();
  moveBot(map, bot);
  await tick();
  expect(container.querySelector<HTMLElement>('.robot')?.style.transition).toBe('');
  vi.unstubAllGlobals();
});

test('transitionend from a child does not end the glide, the node own one does', async () => {
  const { map, bot } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  moveBot(map, bot);
  await tick();
  const health = container.querySelector<HTMLElement>('.health')!;
  health.querySelector('.health-bar')!.dispatchEvent(new Event('transitionend', { bubbles: true }));
  expect(health.style.transition).toContain('translate');
  health.dispatchEvent(new Event('transitionend'));
  expect(health.style.transition).toBe('');
});

test('shows floating damage and heal numbers and the health trail', async () => {
  const { map, bot: base } = setup();
  const bot = base as Robot;
  const { container } = render(BattleBoard, { map });
  await tick();
  expect(container.querySelector('.float-number')).toBeNull();
  expect(container.querySelector('.health-trail')).not.toBeNull();
  bot.damaged = 7;
  await tick();
  expect(container.querySelector('.float-damage')?.textContent).toBe('-7');
  bot.healed = 4;
  await tick();
  expect(container.querySelector('.float-heal')?.textContent).toBe('+4');
});

test('marks the robot whose turn it is with the turn ring class', async () => {
  const { map, bot: base } = setup();
  const bot = base as Robot;
  const { container } = render(BattleBoard, { map });
  await tick();
  expect(container.querySelector('.robot_animated')).toBeNull();
  bot.animate();
  await tick();
  expect(container.querySelector('.robot.robot_animated')).not.toBeNull();
});

test('status animation classes follow the robot flags', async () => {
  const { map, bot } = setup();
  bot.shield = 1;
  const { container } = render(BattleBoard, { map });
  await tick();
  expect(container.querySelector('.shield')?.classList.contains('shield_pulse')).toBe(false);
  expect(container.querySelector('.robot')?.classList.contains('hack_glitch')).toBe(false);
  bot.shieldBlocked = true;
  bot.hackGlitch = true;
  await tick();
  expect(container.querySelector('.shield')?.classList.contains('shield_pulse')).toBe(true);
  expect(container.querySelector('.robot')?.classList.contains('hack_glitch')).toBe(true);
});

test('a teleported robot fades in at the target instead of gliding', async () => {
  const { map, bot } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  markAppearance(bot, 'teleport');
  moveBot(map, bot);
  await tick();
  const robot = container.querySelector<HTMLElement>('.robot');
  expect(robot?.closest('td')?.cellIndex).toBe(4);
  expect(robot?.style.transition).toContain('opacity');
  expect(robot?.style.transition).not.toContain('translate');
  expect(robot?.style.getPropertyValue('opacity')).toBe('1');
});

test('a robot placed after the first render pops in', async () => {
  const { map } = setup();
  const registry = createRobotRegistry({ graphics: noGraphics, scheduler: () => undefined });
  const { container } = render(BattleBoard, { map });
  await tick();
  const placed = registry.createRobotUsingTypeName('hunter');
  createTeam('team2', [placed], false);
  map.tryToPlaceRobot(placed, createCoord(2, 1));
  await tick();
  const robots = container.querySelectorAll<HTMLElement>('.robot');
  expect(robots).toHaveLength(2);
  const popped = [...robots].find((r) => r.closest('td')?.cellIndex === 2)!;
  expect(popped.style.transition).toContain('scale');
});

test('a spawned clone appears with the spawn animation', async () => {
  const { map } = setup();
  const registry = createRobotRegistry({ graphics: noGraphics, scheduler: () => undefined });
  const { container } = render(BattleBoard, { map });
  await tick();
  const clone = registry.createRobotUsingTypeName('hunter');
  createTeam('team2', [clone], false);
  markAppearance(clone, 'spawn');
  map.tryToPlaceRobot(clone, createCoord(2, 1));
  await tick();
  const el = [...container.querySelectorAll<HTMLElement>('.robot')].find((r) => r.closest('td')?.cellIndex === 2)!;
  expect(el.style.transition).toContain('scale');
});

test('appearance animations are skipped with reduced motion', async () => {
  const { map, bot } = setup();
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: true, media: q, addEventListener() {}, removeEventListener() {} }));
  const { container } = render(BattleBoard, { map });
  await tick();
  markAppearance(bot, 'teleport');
  moveBot(map, bot);
  await tick();
  expect(container.querySelector<HTMLElement>('.robot')?.style.transition).toBe('');
  vi.unstubAllGlobals();
});

test('explosions and nukes get timed animation durations and a nuke shakes the board', async () => {
  const { map } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  const area = map.getAreaByCoord(createCoord(3, 1))!;
  area.setExplosion(true);
  await tick();
  const explosion = container.querySelector<HTMLElement>('.explosion');
  expect(explosion?.style.getPropertyValue('--fx-ms')).toMatch(/^\d+(\.\d+)?ms$/);
  expect(container.querySelector('table.nuke_active')).toBeNull();
  area.setExplosion(false, true);
  await tick();
  expect(container.querySelector('table.nuke_active')).not.toBeNull();
  expect(container.querySelector('.nuke')).not.toBeNull();
});

test('a destroyed robot gets the destroy animation class before the broken sprite', async () => {
  const { map, bot } = setup();
  const { container } = render(BattleBoard, { map });
  await tick();
  bot.destroyed = true;
  await tick();
  expect(container.querySelector('.robot.robot_destroyed')).not.toBeNull();
  expect(container.querySelector('.broken')).not.toBeNull();
});

test('the destroy animation never hides the destroyed robot sprite', () => {
  const sass = sassSource;
  const rule = /^\.robot_destroyed\n((?: {2}.*\n)+)/m.exec(sass)?.[1] ?? '';
  expect(rule).not.toMatch(/forwards|both/);
  const frames = /@keyframes bot-destroy\n((?: {2,}.*\n)+)/.exec(sass)?.[1] ?? '';
  expect(frames).not.toMatch(/opacity:\s*0/);
});
