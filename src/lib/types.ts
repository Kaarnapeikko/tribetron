import type { AreaMap } from './area.svelte';
import type { Scenario, CampaignData } from './schemas';

export type { Scenario, CampaignData };

/** Data and behaviour of one kind of robot. Concrete types live in src/lib/robots. */
export interface RobotType {
  typeName: string;
  maxHealth: number;
  takeTurn(bot: Robot, map: AreaMap, team: Team): void;
  description?: string;
  intelligence?: string;
  levelRequirement?: number;
  price?: number;
  meleeDamage?: number;
  rangedDamage?: number;
  range?: number;
  heal?: number;
  radiationDamage?: number;
  explosiveDamage?: number;
  turnsToExplode?: number;
  lifeSpan?: number;
  cannotBeTeleported?: boolean;
  /** Movement sound file, relative to public/ (for example 'sfx/heavy-step.wav'). Defaults to DEFAULT_MOVE_SOUND. */
  moveSound?: string;
  /** Attack sound file, relative to public/. Played when this robot attacks. Defaults to DEFAULT_ATTACK_SOUND. */
  attackSound?: string;
  /** Sound played when this robot is destroyed, relative to public/. Defaults to the 'destroyed' clip. */
  destroyedSound?: string;
  /** Sound played when this robot is healed. Defaults to the 'heal' clip. */
  healSound?: string;
  /** Sound played when this robot is stunned. Defaults to the 'stun' clip. */
  stunSound?: string;
  /** Sound played when this robot is shielded. Defaults to the 'shield' clip. */
  shieldSound?: string;
  /** Sound played when this robot explodes. Defaults to the 'explosion' clip. */
  explosionSound?: string;
  /** Sound played when this robot's shield absorbs a hit. Defaults to the 'shieldBlock' clip. */
  shieldBlockSound?: string;
  /** Sound played when this robot hacks an enemy. Defaults to the 'hack' clip. */
  hackSound?: string;
  /** Sound played when this robot is teleported. Defaults to the 'teleport' clip. */
  teleportSound?: string;
  /** Sound played when this robot lays a trap. Defaults to the 'trap' clip. */
  trapSound?: string;
  /** Sound played when this robot spawns a clone. Defaults to the 'spawn' clip. */
  spawnSound?: string;
  /** Sound played when this robot triggers a mine. Defaults to the 'explosion' clip. */
  mineSound?: string;
  unplaceable?: boolean;
  destroyEffect?(bot: Robot, map: AreaMap, team: Team): void;
  receiveDamageEffect?(sourceBot: Robot, damage: number, map: AreaMap | undefined, melee?: boolean): void;
  /** Called when a stunned robot skips its turn (Multiplicator ages while stunned). Returns true while alive. */
  reduceLifeSpan?(bot: Robot, map: AreaMap, team: Team): boolean;
}

/** Robot surface that robot types, Team, Player and abilities rely on. */
export interface Robot {
  type: RobotType;
  destroyed: boolean;
  currentHealth: number;
  team: Team;
  shield: number;
  stunned: number;
  hacked?: boolean;
  /** Short-lived animation flags set by the Robot class. */
  shieldBlocked?: boolean;
  hackGlitch?: boolean;
  isInjured(): boolean;
  setTeam(team: Team): void;
  takeTurn(map: AreaMap): void;
  receiveHealing(source: string, amount: number): void;
  receiveDamage(source: string, damage: number, map?: unknown, sourceBot?: Robot, melee?: boolean): void;
  stun(turns: number): void;
  resetHealth(): void;
}

/** Creates robots for Player and Team loading. Injected instead of Angular DI. */
export interface RobotFactory {
  createAvatar(type: RobotType): Robot;
  createRobotUsingTypeName(typeName: string): Robot;
}

export interface BotsByType {
  typeName: string;
  bots: Robot[];
}

export interface Team {
  name: string;
  robots: Robot[];
  isEnemy?: boolean;
  botsByTypeAlive: BotsByType[];
  containsBot(robot: Robot): boolean;
  updateBotCount(): void;
  botsRemaining(): number;
  botsPerTypeRemaining(): BotsByType[];
  addBot(robot: Robot): void;
  destroyedBots(): Robot[];
  removeBot(robot: Robot): void;
  removeBotsByTypeName(typeName: string): void;
}

export interface Player {
  name: string;
  money: number;
  team: Team;
  level: number;
  tactics: boolean;
  avatar: Robot;
  levelUp(): void;
}

/** A single map cell that can hold a trap. */
export interface Area {
  setTrap(trap?: unknown): void;
}

export interface Campaign {
  scenarios: string[];
  currentScenario: string;
  loaded?: boolean;
  loadedScenario?: Scenario;
  advanceCampaign(): void;
  isCompleted(): boolean;
}
