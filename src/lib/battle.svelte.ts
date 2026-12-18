import { createCoord, createMap } from './area.svelte';
import type { Area, AreaMap } from './area.svelte';
import { createOpponent, getOpponentByName, getOpponents } from './ai';
import type { Opponent } from './ai';
import { createGameState } from './game.svelte';
import type { GameState } from './game.svelte';
import type { Player } from './player';
import type { Session } from './session.svelte';
import { createTeam } from './team';
import { createTrap, getTrapTypes } from './trap';
import type { Robot, Scenario, Team } from './types';

export function placeTeam(map: AreaMap, team: Team): void {
  for (const robot of team.robots) map.placeRobotAtRandomFreeSpot(robot, team.isEnemy);
}

/**
 * The battle field, both teams and the turn order of one battle. Shared by the battle,
 * custom battle and rumble screens. `tick` changes after every turn so views of plain
 * (non reactive) team data can refresh.
 */
export class Battle {
  tick = $state(0);
  tacticsPhase = $state(false);
  botToPlace = $state(0);
  readonly teams: Team[];
  readonly gameState: GameState;
  private botsToPlace: Robot[] = [];
  private botsToPlaceRandomly: Robot[] = [];

  constructor(
    readonly map: AreaMap,
    readonly team: Team,
    readonly enemyTeam: Team,
    rounds: number,
  ) {
    this.teams = [team, enemyTeam];
    this.gameState = createGameState(this.teams, rounds);
  }

  get nextBotToPlace(): Robot | undefined {
    return this.botsToPlace[this.botToPlace];
  }

  /** Places the player's team at random, or starts the tactics phase when the player may place bots. */
  placePlayerTeam(tactics: boolean): void {
    if (!tactics) {
      placeTeam(this.map, this.team);
      return;
    }
    this.botsToPlaceRandomly = this.team.robots.filter((bot) => bot.type.unplaceable);
    if (this.botsToPlaceRandomly.length === this.team.robots.length) {
      placeTeam(this.map, this.team);
      return;
    }
    this.botsToPlace = this.team.robots.filter((bot) => !this.botsToPlaceRandomly.includes(bot));
    this.tacticsPhase = true;
    this.botToPlace = 0;
  }

  /** Places the next bot of the tactics phase on the left side of the arena. */
  placeBot(area: Area): void {
    const bot = this.nextBotToPlace;
    if (!bot || !area.isEmpty() || area.xCoord >= this.map.width / 2 - 1) return;
    area.setRobot(bot);
    this.botToPlace++;
    this.tacticsPhase = this.nextBotToPlace !== undefined;
    if (!this.tacticsPhase) {
      for (const random of this.botsToPlaceRandomly) this.map.placeRobotAtRandomFreeSpot(random, false);
    }
  }

  isOver(): boolean {
    return this.gameState.isOver();
  }

  /**
   * Plays the turn of the next robot in the queue. A robot type that fails (for example a bot destroyed
   * by a trap in the middle of its move) is reported and the battle goes on with the next robot, as the
   * legacy $interval loop did through Angular's exception handler.
   */
  step(): void {
    if (this.isOver()) return;
    try {
      this.gameState.nextRobot().takeTurn(this.map);
    } catch (error) {
      console.error(error);
    }
    this.teams.forEach((team) => team.updateBotCount());
    this.tick++;
  }

  /** Alive bots of a team, grouped by type in the order of the shop. */
  aliveBots(team: Team): Robot[] {
    void this.tick;
    return team.botsPerTypeRemaining().flatMap((group) => group.bots);
  }

  winMessage(): string {
    const winner = this.gameState.getWinner();
    return winner ? winner.name + ' are victorious!' : 'Battle ended in a draw.';
  }
}

export interface BattleSetup {
  battle: Battle;
  opponent: Opponent;
  reward: number;
}

function opponentOf(scenario: { opponent?: string }): Opponent {
  const Type = (scenario.opponent ? getOpponentByName(scenario.opponent) : undefined) ?? getOpponents()[0];
  return createOpponent(Type);
}

/** Port of BattleController.init: an arena battle against a roster. */
export function setupArenaBattle(session: Session, player: Player, scenario: Scenario): BattleSetup {
  if (scenario.type !== 'arena') throw new Error('Not an arena scenario');
  const typeNames = session.botTypeNames;
  const map = createMap(scenario.areaWidth, scenario.areaHeight);
  const bots = scenario.rosterOpponent.map((typeName) => {
    const type =
      typeName === 'unknown'
        ? session.botTypes[Math.floor(Math.random() * session.botTypes.length)]
        : session.findBotType(typeName);
    if (!type) throw new Error('Unknown bot type: ' + typeName);
    return session.createRobot(type);
  });
  const enemyTeam = createTeam(scenario.opponentTeamName, bots, true, typeNames);
  const battle = new Battle(map, player.team, enemyTeam, scenario.rounds);
  battle.placePlayerTeam(player.tactics);
  placeTeam(map, enemyTeam);
  for (const trapName of scenario.traps ?? []) {
    const trapType = getTrapTypes().find((Type) => new Type().name === trapName);
    if (trapType) map.placeTrapAtRandomFreeSpot(createTrap(trapType));
  }
  return { battle, opponent: opponentOf(scenario), reward: scenario.reward };
}

/** Port of CustomBattleController.init: a battle on a hand made map. */
export function setupCustomBattle(session: Session, player: Player, scenario: Scenario): BattleSetup {
  if (scenario.type !== 'battle') throw new Error('Not a custom battle scenario');
  const height = scenario.rows.length;
  const width = scenario.rows[0].length;
  const map = createMap(width, height);
  const enemyTeam = createTeam(scenario.opponentTeamName, [], true, session.botTypeNames);
  for (let y = 0; y < height; y++) {
    const rowAreas = map.getAreasByRow(y);
    for (let x = 0; x < width; x++) {
      const area = rowAreas[x];
      const objectName = scenario.rows[y][x].object;
      area.isWall = objectName === 'wall';
      if (area.isWall) continue;
      const botType = session.findBotType(objectName);
      if (botType) {
        const bot = session.createRobot(botType);
        enemyTeam.addBot(bot);
        area.setRobot(bot);
      }
      const trapType = getTrapTypes().find((Type) => new Type().jsonName === objectName);
      if (trapType) area.setTrap(createTrap(trapType));
    }
  }
  const battle = new Battle(map, player.team, enemyTeam, scenario.rounds);
  battle.placePlayerTeam(player.tactics);
  return { battle, opponent: opponentOf(scenario), reward: scenario.reward };
}

export interface RumbleOptions {
  mapWidth: number;
  mapHeight: number;
  botsPerTeam: number;
  trapAmount: number;
  randomWalls: number;
}

export const RUMBLE_ROUNDS = 25;

/** Port of RumbleController.validateOptions. Returns an empty string for valid options. */
export function validateRumbleOptions(options: RumbleOptions): string {
  const areaSpace = (options.mapWidth - 4) * (options.mapHeight - 2);
  let message = areaSpace < options.botsPerTeam * 2 + options.trapAmount ? 'Map is too small for robots and traps. ' : '';
  if (options.randomWalls >= options.mapWidth - 2 || options.randomWalls >= options.mapHeight - 2) {
    message += 'Too many walls.';
  }
  return message;
}

/** Port of RumbleController.init: two random teams on a random map. */
export function setupRumble(session: Session, options: RumbleOptions): Battle {
  const randomTeam = (name: string, isEnemy?: boolean): Team => {
    const bots: Robot[] = [];
    for (let i = 0; i < options.botsPerTeam; i++) {
      const types = session.botTypes;
      bots.push(session.createRobot(types[Math.floor(Math.random() * types.length)]));
    }
    return createTeam(name, bots, isEnemy, session.botTypeNames);
  };
  const map = createMap(options.mapWidth, options.mapHeight);
  for (let i = 0; i < options.randomWalls; i++) {
    const x = 1 + Math.floor(Math.random() * (map.width - 2));
    const y = 1 + Math.floor(Math.random() * (map.height - 2));
    const area = map.getAreaByCoord(createCoord(x, y));
    if (area) area.isWall = true;
  }
  const battle = new Battle(map, randomTeam('Corobons'), randomTeam('Tributrons', true), RUMBLE_ROUNDS);
  placeTeam(map, battle.team);
  placeTeam(map, battle.enemyTeam);
  for (let i = 0; i < options.trapAmount; i++) {
    const types = getTrapTypes();
    map.placeTrapAtRandomFreeSpot(createTrap(types[Math.floor(Math.random() * types.length)]));
  }
  return battle;
}
