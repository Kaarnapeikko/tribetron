import { createCoord, createMap, notifyAttack, notifyLoot } from './area.svelte';
import type { Area, AreaMap } from './area.svelte';
import { createGameState } from './game.svelte';
import type { GameState } from './game.svelte';
import { getLootTypesAsObjects } from './loot';
import type { Player } from './player';
import type { Session } from './session.svelte';
import { getGameSpeed } from './settings';
import { createTeam } from './team';
import { createTrap, getTrapTypes } from './trap';
import type { Robot, Scenario, Team } from './types';

export type VentureScenario = Extract<Scenario, { type: 'venture' }>;

/** Rounds are effectively unlimited in a venture. */
const VENTURE_ROUNDS = 9000;

/**
 * Port of VentureController: the avatar walks a hand made map, fights monsters and picks up loot.
 * After every player move the monsters take their turns, one `stepMonsters` call at a time.
 */
export class Venture {
  readonly map: AreaMap;
  readonly monsters: Team;
  readonly avatarTeam: Team;
  readonly gameState: GameState;
  message = $state<string | undefined>();
  /** Counts shown messages, so the same text shown twice restarts the display timer. */
  messageCount = $state(0);
  ventureOver = $state(false);
  monstersTurnPlaying = $state(false);
  /** Changes whenever the map changed, for views of non reactive team data. */
  tick = $state(0);
  private monstersRound = 0;

  constructor(
    session: Session,
    readonly player: Player,
    scenario: VentureScenario,
  ) {
    const height = scenario.rows.length;
    const width = scenario.rows[0].length;
    this.map = createMap(width, height);
    this.monsters = createTeam('enemy', [], true, session.botTypeNames);
    const lootTypes = getLootTypesAsObjects();
    for (let y = 0; y < height; y++) {
      const rowAreas = this.map.getAreasByRow(y);
      for (let x = 0; x < width; x++) {
        const area = rowAreas[x];
        const objectName = scenario.rows[y][x].object;
        area.isWall = objectName === 'wall';
        if (area.isWall) continue;
        const botType = session.findBotType(objectName);
        if (botType) {
          const bot = session.createRobot(botType);
          this.monsters.addBot(bot);
          area.setRobot(bot);
        }
        const trapType = getTrapTypes().find((Type) => new Type().jsonName === objectName);
        if (trapType) area.setTrap(createTrap(trapType));
        if (objectName === 'player') area.setRobot(player.avatar);
        const loot = lootTypes.find((type) => type.cssName === objectName);
        if (loot) area.setLoot(loot);
      }
    }
    this.avatarTeam = createTeam('avatar', [player.avatar], false, session.botTypeNames);
    this.gameState = createGameState([this.avatarTeam, this.monsters], VENTURE_ROUNDS);
    this.displayMessage('Venture begins');
  }

  /** Shows a message until `clearMessage` is called. The screen clears it after a delay. */
  displayMessage(message: string): void {
    this.message = message;
    this.messageCount++;
  }

  clearMessage(): void {
    this.message = undefined;
  }

  playerArea(): Area | undefined {
    return this.map.findAreaWithBotByTypeName(this.player.avatar.type.typeName)[0];
  }

  canPlayerMove(): boolean {
    return !(this.ventureOver || this.player.avatar.destroyed || this.monstersTurnPlaying);
  }

  isClickable(area: Area): boolean {
    const playerArea = this.playerArea();
    return !area.isWall && !!playerArea && this.canPlayerMove() && area.calculateDistance(playerArea) === 1;
  }

  /** Moves, attacks or picks up loot on an area next to the avatar. Returns true when the monsters should now move. */
  playerMove(x: number, y: number): boolean {
    if (!this.canPlayerMove()) return false;
    const playerArea = this.playerArea();
    const clicked = this.map.getAreaByCoord(createCoord(x, y));
    if (!playerArea || !clicked || playerArea.calculateDistance(clicked) !== 1 || clicked.isWall) return false;
    const avatar = this.player.avatar;
    if (clicked.robot) {
      this.handleEnemy(clicked, avatar);
    } else if (clicked.loot) {
      this.handleLoot(clicked);
    } else {
      this.map.moveBot(playerArea, clicked);
    }
    this.tick++;
    if (this.ventureOver) return false;
    this.startMonstersTurn();
    return true;
  }

  private handleEnemy(enemyArea: Area, avatar: Robot): void {
    const enemy = enemyArea.robot as Robot;
    if (enemy.destroyed) {
      enemyArea.setRobot(null);
      this.monsters.removeBot(enemy);
      this.gameState.removeBotFromQueue(enemy);
    } else {
      notifyAttack(avatar);
      enemy.receiveDamage(avatar.type.typeName, avatar.type.meleeDamage ?? 0, this.map);
    }
  }

  private handleLoot(lootArea: Area): void {
    const loot = lootArea.loot;
    if (!loot) return;
    loot.pickup(this.player);
    notifyLoot(loot);
    this.displayMessage(loot.pickupMessage);
    if (loot.goal) this.ventureOver = true;
    else lootArea.setLoot(null);
  }

  private startMonstersTurn(): void {
    this.gameState.robotTurn = 1;
    this.monstersTurnPlaying = true;
    this.monstersRound = this.gameState.round;
  }

  /** Lets the next monster act. Returns false, and ends the monsters' turn, when the round is over. */
  stepMonsters(): boolean {
    const playing = !this.gameState.isOver() && (this.gameState.round === this.monstersRound || this.player.avatar.stunned > 0);
    if (!playing) {
      this.monstersTurnPlaying = false;
      return false;
    }
    try {
      this.gameState.nextRobot().takeTurn(this.map);
    } catch (error) {
      console.error(error);
    }
    this.monsters.updateBotCount();
    this.tick++;
    return true;
  }

  /** Interval in milliseconds between monster turns. */
  get monsterInterval(): number {
    return 50 * getGameSpeed();
  }

  /** Direction of an arrow key, as [dx, dy], or undefined for other keys. */
  static direction(key: string): [number, number] | undefined {
    switch (key) {
      case 'ArrowLeft':
        return [-1, 0];
      case 'ArrowUp':
        return [0, -1];
      case 'ArrowRight':
        return [1, 0];
      case 'ArrowDown':
        return [0, 1];
      default:
        return undefined;
    }
  }
}
