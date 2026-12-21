import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAbilityByName, reset } from '../abilities';
import {
  createCoord,
  createMap,
  setHackListener,
  setHealListener,
  setMineListener,
  setShieldBlockListener,
  setShieldListener,
  setSpawnListener,
  setStunListener,
  setTeleportListener,
  setTrapListener,
  type AreaMap,
} from '../area.svelte';
import { createGameState } from '../game.svelte';
import { createTeam } from '../team';
import { createTrap, getTrapTypes, Mine, StunMine } from '../trap';
import type { Robot } from '../types';
import { createRobotRegistry, type RobotRegistry } from './registry';

describe('Sound hooks fired from game code', () => {
  let registry: RobotRegistry;
  let map: AreaMap;
  const listener = vi.fn();
  const setters = [
    setHackListener,
    setHealListener,
    setMineListener,
    setShieldBlockListener,
    setShieldListener,
    setSpawnListener,
    setStunListener,
    setTeleportListener,
    setTrapListener,
  ];

  beforeEach(() => {
    listener.mockClear();
    reset();
    registry = createRobotRegistry({
      graphics: { drawLazer: vi.fn(), drawLunge: vi.fn(), drawProjectile: vi.fn() },
      scheduler: () => undefined,
    });
    map = createMap(12, 12);
  });

  afterEach(() => setters.forEach((set) => set(undefined)));

  const place = (typeName: string, isEnemy: boolean, x: number, y: number): Robot => {
    const bot = registry.createRobotUsingTypeName(typeName);
    map.tryToPlaceRobot(bot, createCoord(x, y));
    createTeam('name', [bot], isEnemy);
    return bot;
  };

  it('Shield ability fires the shield hook', () => {
    setShieldListener(listener);
    const bot = place('box', false, 1, 1);
    getAbilityByName('Shield')!.activate('test', bot);
    expect(listener).toHaveBeenCalledExactlyOnceWith(bot);
  });

  it('a shield absorbing a hit fires the shield block hook', () => {
    setShieldBlockListener(listener);
    const bot = place('box', false, 1, 1);
    bot.receiveDamage('test', 1, map);
    expect(listener).not.toHaveBeenCalled();
    bot.shield = 1;
    bot.receiveDamage('test', 1, map);
    expect(listener).toHaveBeenCalledExactlyOnceWith(bot);
  });

  it('receiveHealing fires the heal hook', () => {
    setHealListener(listener);
    const bot = place('box', false, 1, 1);
    bot.receiveHealing('test', 1);
    expect(listener).toHaveBeenCalledExactlyOnceWith(bot);
  });

  it('Stun ability and stun mines fire the stun hook', () => {
    setStunListener(listener);
    const bot = place('box', false, 1, 1);
    getAbilityByName('Stun')!.activate('test', bot);
    expect(listener).toHaveBeenCalledTimes(1);
    createTrap(StunMine).triggerTrap({ setTrap: vi.fn() }, bot, map);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('a mine fires the mine hook but a stun mine does not', () => {
    setMineListener(listener);
    const bot = place('box', false, 1, 1);
    const area = { setTrap: vi.fn() };
    createTrap(StunMine).triggerTrap(area, bot, map);
    expect(listener).not.toHaveBeenCalled();
    createTrap(Mine).triggerTrap(area, bot, map);
    expect(listener).toHaveBeenCalledExactlyOnceWith(bot);
  });

  it('stepping onto a mine on the map fires the mine hook', () => {
    setMineListener(listener);
    const bot = place('box', false, 1, 1);
    map.getAreaByCoord(createCoord(1, 2))!.setTrap(createTrap(getTrapTypes()[0]));
    map.moveBot(map.getAreaByCoord(createCoord(1, 1))!, map.getAreaByCoord(createCoord(1, 2)));
    expect(listener).toHaveBeenCalledExactlyOnceWith(bot);
  });

  it('Teleport fires the teleport hook for the moved bot', () => {
    setTeleportListener(listener);
    const bot = place('box', false, 1, 1);
    const teleport = getAbilityByName('Teleport')!;
    teleport.activate('test', bot);
    expect(listener).not.toHaveBeenCalled();
    teleport.activate('test', bot, map, map.getAreaByCoord(createCoord(5, 5)));
    expect(listener).toHaveBeenCalledExactlyOnceWith(bot);
  });

  it('Hacker and Hackram fire the hack hook', () => {
    setHackListener(listener);
    const hacker = place('hacker', false, 1, 1);
    place('box', true, 1, 2);
    hacker.takeTurn(map);
    expect(listener).toHaveBeenCalledExactlyOnceWith(hacker);
    listener.mockClear();
    const hackram = place('hackram', false, 5, 5);
    place('box', true, 5, 8);
    hackram.takeTurn(map);
    expect(listener).toHaveBeenCalledExactlyOnceWith(hackram);
  });

  it('Trapper fires the trap hook when it lays a trap', () => {
    setTrapListener(listener);
    const trapper = place('trapper', false, 5, 5);
    place('box', true, 5, 6);
    trapper.takeTurn(map);
    expect(listener).toHaveBeenCalledExactlyOnceWith(trapper);
  });

  it('Multiplicator fires the spawn hook with the clone', () => {
    setSpawnListener(listener);
    const multiplicator = place('multiplicator', false, 3, 5);
    const enemy = place('box', true, 1, 2);
    createGameState([multiplicator.team, enemy.team], 25);
    multiplicator.takeTurn(map);
    const clone = multiplicator.team.robots.find((r) => r !== multiplicator)!;
    expect(listener).toHaveBeenCalledExactlyOnceWith(clone);
  });
});
