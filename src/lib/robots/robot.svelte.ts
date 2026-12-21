import { add } from '../battlelog.svelte';
import { notifyAttack, type AreaMap, type Scheduler } from '../area.svelte';
import { getGameSpeed } from '../settings';
import type { GraphicsUtil } from './graphics';
import type { Robot as RobotInterface, RobotType, Team } from '../types';

const defaultScheduler: Scheduler = (callback, delayMs) => {
  setTimeout(callback, delayMs);
};

/**
 * A robot on the battle field. Mutable fields are $state so templates update on change.
 * Timed animation flags are cleared through the injected scheduler. */
export class Robot implements RobotInterface {
  stunned = $state(0);
  typeName: string;
  destroyed = $state(false);
  currentHealth = $state(0);
  damaged = $state(0);
  shield = $state(0);
  myTurn = $state(false);
  beingHealed = $state(false);
  /** Health actually restored by the latest heal (the nominal heal if nothing was restored). Cleared with `beingHealed`. */
  healed = $state(0);
  /** True briefly after the shield absorbed a hit, for the pulse animation. */
  shieldBlocked = $state(false);
  /** True briefly after `hacked` toggled, for the glitch animation. */
  hackGlitch = $state(false);
  private hackedState = $state<boolean | undefined>();
  team!: Team;

  constructor(
    public type: RobotType,
    private scheduler: Scheduler = defaultScheduler,
    private graphics?: GraphicsUtil,
  ) {
    this.typeName = type.typeName;
    this.currentHealth = type.maxHealth;
  }

  get hacked(): boolean | undefined {
    return this.hackedState;
  }

  set hacked(value: boolean | undefined) {
    if (value === this.hackedState) return;
    this.hackedState = value;
    this.hackGlitch = true;
    this.afterAnimationDelay(() => {
      this.hackGlitch = false;
    });
  }

  private afterAnimationDelay(callback: () => void): void {
    this.scheduler(callback, 100 * getGameSpeed());
  }

  animate(): void {
    this.myTurn = true;
    this.afterAnimationDelay(() => {
      this.myTurn = false;
    });
  }

  takeTurn(map: AreaMap): void {
    this.animate();
    if (this.stunned < 1) {
      this.type.takeTurn(this, map, this.team);
    } else {
      add(this.type.typeName + ' is stunned and skips the turn');
      this.stunned -= 1;
      if (this.type.typeName == 'multiplicator') {
        this.type.reduceLifeSpan?.(this, map, this.team);
      }
    }
  }

  setTeam(team: Team): void {
    this.team = team;
  }

  getTypeClass(): string {
    const postfix = this.team.isEnemy ? '_enemy' : '';
    const turnClass = this.myTurn ? ' robot_animated' : '';
    return this.type.typeName + postfix + turnClass;
  }

  receiveDamage(
    source: string,
    damage: number,
    map?: unknown,
    sourceBot?: RobotInterface,
    melee?: boolean,
    hitSound?: string,
  ): void {
    if (this.destroyed) return;
    if (melee && sourceBot && map && this.graphics) {
      const attackerArea = (map as AreaMap).findAreaWhereBotIs(sourceBot);
      const targetArea = (map as AreaMap).findAreaWhereBotIs(this);
      if (attackerArea && targetArea) this.graphics.drawLunge(attackerArea, targetArea);
    }
    if (this.shield > 0) {
      this.shield--;
      this.shieldBlocked = true;
      this.afterAnimationDelay(() => {
        this.shieldBlocked = false;
      });
      return;
    }
    // Shield-absorbed hits stay silent. Sourceless damage plays only when the caller names a clip.
    if (sourceBot) notifyAttack(sourceBot);
    else if (hitSound) notifyAttack(this, hitSound);
    this.currentHealth = Math.max(0, this.currentHealth - damage);
    add(this.type.typeName + ' receives ' + damage + ' damage from ' + source);
    if (sourceBot && this.type.receiveDamageEffect) {
      this.type.receiveDamageEffect(sourceBot, damage, map as AreaMap | undefined, melee);
    }
    if (this.currentHealth <= 0) {
      add(this.type.typeName + ' is destroyed');
      this.destroyed = true;
      if (this.type.destroyEffect) this.type.destroyEffect(this, map as AreaMap, this.team);
    }
    this.damaged = damage;
    this.afterAnimationDelay(() => {
      this.damaged = 0;
    });
  }

  receiveHealing(source: string, heal: number): void {
    this.destroyed = false;
    const before = this.currentHealth;
    this.currentHealth = Math.min(this.type.maxHealth, this.currentHealth + heal);
    const restored = this.currentHealth - before;
    this.healed = restored > 0 ? restored : heal;
    add(source + ' heals ' + this.type.typeName + ' for ' + heal + ' health');
    this.beingHealed = true;
    this.afterAnimationDelay(() => {
      this.beingHealed = false;
      this.healed = 0;
    });
  }

  /**
   * $state fields live behind prototype accessors, so JSON.stringify would skip them.
   * Saves only need the type and health (see PlayerSave in player.ts).
   */
  toJSON(): { typeName: string; currentHealth: number } {
    return { typeName: this.typeName, currentHealth: this.currentHealth };
  }

  isInjured(): boolean {
    return this.currentHealth < this.type.maxHealth;
  }

  calculatePercentageOfHealth(): number {
    return Math.round((this.currentHealth / this.type.maxHealth) * 100);
  }

  stun(stunTime: number): void {
    this.stunned = stunTime;
  }

  cleanEffects(): void {
    this.stunned = 0;
    this.shield = 0;
  }

  resetHealth(): void {
    this.currentHealth = this.type.maxHealth;
  }

  reset(): void {
    this.cleanEffects();
    this.resetHealth();
  }
}
