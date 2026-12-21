import type { Area, AreaMap } from '../area.svelte';
import type { Robot, RobotType, Team } from '../types';
import { locate, type RobotDeps } from './robottype';

export class Cannoneer implements RobotType {
  levelRequirement = 2;
  price = 12;
  maxHealth = 12;
  explosiveDamage = 1;
  range = 8;
  intelligence = 'low';
  typeName = 'cannoneer';
  attackSound = 'sfx/cannon.wav';
  description =
    'While unable to move, Cannoneer strikes opponents from afar damaging it and all the surrounding targets';
  readonly #deps: RobotDeps;

  constructor(deps: RobotDeps) {
    this.#deps = deps;
  }

  inflictDamage(map: AreaMap, area: Area, bot: Robot, fromArea?: Area): void {
    if (fromArea) this.#deps.graphics.drawProjectile('cannoneer', fromArea, area);
    const areasNear = map.findAreasCloseToArea(area);
    areasNear.push(area);
    for (const areaNear of areasNear) {
      if (areaNear.robot) areaNear.robot.receiveDamage('Cannoneer', this.explosiveDamage, map, bot);
    }
  }

  takeTurn(bot: Robot, map: AreaMap, team: Team): void {
    const area = locate(bot, map);
    const closestOpponent = area.findClosest(map.findOpponents(team));
    if (closestOpponent && area.calculateDistance(closestOpponent) < this.range) {
      this.inflictDamage(map, closestOpponent, bot, area);
    }
  }
}
