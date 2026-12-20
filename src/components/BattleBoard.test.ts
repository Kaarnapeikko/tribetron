import { render } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { createCoord, createMap } from '../lib/area.svelte';
import { getLog } from '../lib/battlelog.svelte';
import { createRobotRegistry } from '../lib/robots/registry';
import { createTeam } from '../lib/team';
import BattleBoard from './BattleBoard.svelte';

afterEach(() => vi.restoreAllMocks());

function setup() {
  getLog().reset();
  const registry = createRobotRegistry({ graphics: { drawLazer: vi.fn() }, scheduler: () => undefined });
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
