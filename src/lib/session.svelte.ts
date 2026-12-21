import { notifyShop } from './area.svelte';
import { createCampaign, fetchCampaign, fetchScenario, getCampaign, reset as resetCampaign, setLoadedScenario } from './campaign';
import type { Campaign } from './campaign';
import { getAbilitiesByLevel } from './abilities';
import type { Ability } from './abilities';
import { createPlayer, getPlayer, reset as resetPlayer } from './player';
import type { Player } from './player';
import { isThereNoSave, load, save } from './saveload';
import type { RobotRegistry } from './robots/registry';
import type { Robot, RobotType, Scenario } from './types';

export interface LevelUpResult {
  level: number;
  healthBonus: number;
  damageBonus: number;
  tacticsGained: boolean;
  newAbilities: Ability[];
  maxHealth: number;
  meleeDamage: number;
}

export type HubEntry = 'no-player' | 'victory' | 'ready';

export interface SessionDeps {
  registry: RobotRegistry;
  loadCampaignData?: typeof fetchCampaign;
  loadScenario?: typeof fetchScenario;
}

/** Price of repairing a bot to full health. Port of SellOrRepair.calculatePrice. */
export function repairPrice(bot: Robot): number {
  return calculatePrice(bot, 0, true);
}

export function sellPrice(bot: Robot): number {
  return calculatePrice(bot, 1, false);
}

function calculatePrice(bot: Robot, reduction: number, repair: boolean): number {
  const typePrice = bot.type.price ?? 0;
  let price = Math.floor(typePrice * (bot.currentHealth / bot.type.maxHealth)) - reduction;
  price = repair ? typePrice - price : price;
  return price > 0 ? price : 0;
}

/**
 * State that the legacy services kept as global singletons: the player, campaign and current scenario.
 * The player and campaign objects themselves still live in the player.ts and campaign.ts modules, which
 * saveload shares. This class mirrors the parts that screens render so they update reactively.
 */
export class Session {
  player = $state.raw<Player | undefined>();
  campaign = $state.raw<Campaign | undefined>();
  scenario = $state.raw<Scenario | undefined>();
  opponentRoster = $state.raw<string[]>([]);
  roster = $state.raw<Robot[]>([]);
  money = $state(0);
  levelUp = $state.raw<LevelUpResult | undefined>();
  /** True while the hub scenario is loaded, so returning from a modal screen does not advance the campaign again. */
  hubReady = false;
  private showLevelUpPending = false;

  constructor(private deps: SessionDeps) {}

  get botTypes(): RobotType[] {
    return this.deps.registry.getTypesAsObjects();
  }

  get botTypeNames(): string[] {
    return this.deps.registry.getTypeNames();
  }

  createRobot(type: RobotType): Robot {
    return this.deps.registry.createRobot(type);
  }

  getDetails(type: RobotType): string[] {
    return this.deps.registry.getDetails(type);
  }

  get maxRoster(): number {
    const scenario = this.scenario;
    return scenario && 'maxRoster' in scenario ? scenario.maxRoster : 0;
  }

  reset(): void {
    resetCampaign();
    resetPlayer();
    this.player = undefined;
    this.campaign = undefined;
    this.scenario = undefined;
    this.opponentRoster = [];
    this.roster = [];
    this.money = 0;
    this.levelUp = undefined;
    this.hubReady = false;
    this.showLevelUpPending = false;
  }

  private syncPlayer(): void {
    const player = getPlayer();
    this.player = player;
    this.money = player?.money ?? 0;
    this.roster = player ? [...player.team.robots] : [];
  }

  startCampaign(playerName: string, teamName: string): void {
    resetCampaign();
    this.hubReady = false;
    this.scenario = undefined;
    createPlayer(playerName, teamName, this.deps.registry, this.deps.registry.getTypeNames());
    this.syncPlayer();
  }

  /**
   * Testing cheat (issue #60), may be removed or hidden later. Starts a fresh campaign at the given scenario
   * with 5000 trib and the level a normal playthrough would have reached by then.
   */
  async jumpToScenario(name: string): Promise<void> {
    const data = await (this.deps.loadCampaignData ?? fetchCampaign)();
    const index = data.scenarios.indexOf(name);
    if (index < 0) throw new Error(`Unknown scenario: ${name}`);
    const load = this.deps.loadScenario ?? fetchScenario;
    const passed = await Promise.all(data.scenarios.slice(0, index + 1).map((scenario) => load(scenario)));
    this.startCampaign('Tester', 'Testers');
    const campaign = createCampaign(data);
    campaign.currentScenario = name;
    campaign.loaded = true;
    this.campaign = campaign;
    const player = getPlayer();
    if (!player) return;
    for (const scenario of passed) {
      if ('levelup' in scenario && scenario.levelup) this.applyLevelUp(player);
    }
    this.setMoney(5000);
  }

  /** Names of all campaign scenarios, for the jump to scenario cheat. */
  async listScenarios(): Promise<string[]> {
    return (await (this.deps.loadCampaignData ?? fetchCampaign)()).scenarios;
  }

  hasNoSave(): boolean {
    return isThereNoSave();
  }

  loadGame(): void {
    const loaded = load(this.deps.registry, this.deps.registry.getTypeNames());
    this.hubReady = false;
    this.scenario = undefined;
    this.campaign = loaded.campaign;
    this.syncPlayer();
  }

  saveGame(): void {
    const player = getPlayer();
    const campaign = getCampaign();
    if (player && campaign) save(player, campaign);
  }

  /** Port of the GameController start-up: creates or continues the campaign and loads the current scenario. */
  async enterHub(): Promise<HubEntry> {
    const player = getPlayer();
    if (!player) return 'no-player';
    this.syncPlayer();
    if (this.hubReady && this.scenario) return 'ready';

    let campaign = getCampaign();
    let wasLoadedFromSave = false;
    if (!campaign) {
      const data = await (this.deps.loadCampaignData ?? fetchCampaign)();
      campaign = createCampaign(data);
    } else if (campaign.isCompleted()) {
      this.campaign = campaign;
      return 'victory';
    } else if (!campaign.loaded) {
      campaign.advanceCampaign();
    } else {
      campaign.loaded = false;
      wasLoadedFromSave = true;
    }
    this.campaign = campaign;

    const scenario = await (this.deps.loadScenario ?? fetchScenario)(campaign.currentScenario);
    setLoadedScenario(scenario);
    this.scenario = scenario;
    this.opponentRoster = this.opponentRosterOf(scenario);
    this.hubReady = true;
    if ('levelup' in scenario && scenario.levelup && !wasLoadedFromSave) {
      this.levelUp = this.applyLevelUp(player);
      this.showLevelUpPending = true;
    }
    return 'ready';
  }

  /** Returns true once after a level up happened, so the hub shows the level up screen exactly once. */
  takeLevelUpPending(): boolean {
    const pending = this.showLevelUpPending;
    this.showLevelUpPending = false;
    return pending;
  }

  private applyLevelUp(player: Player): LevelUpResult {
    const healthBefore = player.avatar.type.maxHealth;
    const damageBefore = player.avatar.type.meleeDamage ?? 0;
    const tacticsBefore = player.tactics;
    player.levelUp();
    return {
      level: player.level,
      healthBonus: player.avatar.type.maxHealth - healthBefore,
      damageBonus: (player.avatar.type.meleeDamage ?? 0) - damageBefore,
      tacticsGained: player.tactics && !tacticsBefore,
      newAbilities: getAbilitiesByLevel(player.level),
      maxHealth: player.avatar.type.maxHealth,
      meleeDamage: player.avatar.type.meleeDamage ?? 0,
    };
  }

  private opponentRosterOf(scenario: Scenario): string[] {
    if (scenario.type === 'arena') return [...scenario.rosterOpponent];
    if (scenario.type !== 'battle') return [];
    const typeNames = this.deps.registry.getTypeNames();
    const roster: string[] = [];
    for (const row of scenario.rows) {
      for (const cell of row) {
        if (typeNames.includes(cell.object)) roster.push(cell.object);
      }
    }
    return roster;
  }

  /** Port of ShopController.buyBot. */
  buyBot(type: RobotType): void {
    const player = this.player;
    if (!player) throw new Error('No player');
    if ((type.levelRequirement ?? 0) > player.level) throw new Error('Player level too low');
    if (this.maxRoster <= player.team.robots.length) throw new Error('Already at full team size');
    if (this.money < (type.price ?? 0)) {
      notifyShop('noMoney');
      throw new Error('Can`t afford');
    }
    player.team.addBot(this.deps.registry.createRobot(type));
    this.setMoney(this.money - (type.price ?? 0));
    this.roster = [...player.team.robots];
    notifyShop('buy');
  }

  sellBot(bot: Robot): void {
    const player = this.player;
    if (!player) return;
    const price = sellPrice(bot);
    player.team.removeBot(bot);
    this.setMoney(this.money + price);
    this.roster = [...player.team.robots];
    notifyShop('sell');
  }

  repairBot(bot: Robot): void {
    const price = repairPrice(bot);
    if (bot.currentHealth >= bot.type.maxHealth) return;
    if (this.money < price) {
      notifyShop('noMoney');
      return;
    }
    bot.currentHealth = bot.type.maxHealth;
    this.setMoney(this.money - price);
    notifyShop('repair');
  }

  /** Pays a reward to the player, as the legacy mini-games did with `Player.getPlayer().money += reward`. */
  addMoney(amount: number): void {
    this.setMoney(this.money + amount);
  }

  private setMoney(amount: number): void {
    this.money = amount;
    if (this.player) this.player.money = amount;
  }

  /** The hub has to load the next scenario when the player comes back from a battle or mini-game. */
  leaveHub(): void {
    this.hubReady = false;
  }

  findBotType(typeName: string): RobotType | undefined {
    return this.botTypes.find((type) => type.typeName === typeName);
  }
}

let session: Session | undefined;

export function setSession(next: Session | undefined): void {
  session = next;
}

export function getSession(): Session {
  if (!session) throw new Error('Session not initialised');
  return session;
}
