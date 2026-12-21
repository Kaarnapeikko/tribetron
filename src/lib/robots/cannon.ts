import { add } from '../battlelog.svelte';
import type { Area, AreaMap } from '../area.svelte';
import type { Robot, RobotType, Team } from '../types';
import { findLiveBotAreasInBlast, locate, moveToClosestReachableOpponent, type RobotDeps } from './robottype';

export class Cannon implements RobotType {
  levelRequirement = 6;
  price = 70;
  maxHealth = 20;
  explosiveDamage = 9;
  range = 8;
  intelligence = 'medium';
  typeName = 'cannon';
  attackSound = 'sfx/cannon.wav';
  description =
    'Volleys from Cannon inflict explosive damage to target and surrounding bots. Unable to attack if enemy is in close range, so Cannon tries to retreat.';
  readonly #deps: RobotDeps;

  constructor(deps: RobotDeps) {
    this.#deps = deps;
  }

  inflictDamage(map: AreaMap, area: Area, bot: Robot, fromArea?: Area): void {
    if (fromArea) this.#deps.graphics.drawProjectile('cannon', fromArea, area);
    for (const areaNear of findLiveBotAreasInBlast(map, area, 2)) {
      if (areaNear.robot) areaNear.robot.receiveDamage('Cannon', this.explosiveDamage, map, bot);
    }
    area.setExplosion(true);
  }

  takeTurn(bot: Robot, map: AreaMap, team: Team): void {
    const area = locate(bot, map);
    const opponentAreas = map.findOpponents(team);
    const closestOpponent = area.findClosest(opponentAreas);
    if (!closestOpponent) return;
    const distance = area.calculateDistance(closestOpponent);
    if (distance < 2) {
      if (map.moveBotAway(area, closestOpponent)) add('Cannon moves away from the enemy');
    } else if (distance <= this.range) {
      this.inflictDamage(map, closestOpponent, bot, area);
    } else {
      add('Cannon moves towards enemy.');
      moveToClosestReachableOpponent(map, area, closestOpponent, opponentAreas);
    }
  }
}
