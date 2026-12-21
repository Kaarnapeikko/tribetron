<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import { actionPossible as abilityPossible, getAbilities, reduceCooldowns, reset as resetAbilities } from '../lib/abilities';
  import type { Ability } from '../lib/abilities';
  import type { Area } from '../lib/area.svelte';
  import { createAutoPlay } from '../lib/autoplay.svelte';
  import type { AutoPlay } from '../lib/autoplay.svelte';
  import type { BattleSetup } from '../lib/battle.svelte';
  import type { Player } from '../lib/player';
  import type { Robot } from '../lib/robots/robot.svelte';
  import { battleState } from '../lib/music.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';
  import type { Session } from '../lib/session.svelte';
  import { getGameSpeed } from '../lib/settings';
  import type { Scenario } from '../lib/types';
  import BattleBoard from './BattleBoard.svelte';
  import SpeedButtons from './SpeedButtons.svelte';

  interface Props {
    /** Builds the battle of the loaded scenario. The arena and the custom battle screens differ only here. */
    setup: (session: Session, player: Player, scenario: Scenario) => BattleSetup;
  }

  const props: Props = $props();
  const router = getRouter();
  const session = getSession();

  const player = session.player;
  const scenario = session.scenario;

  let error = $state('');
  let current: BattleSetup | undefined;
  if (player && scenario) {
    try {
      current = untrack(() => props.setup(session, player, scenario));
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
    }
  }
  const battle = current?.battle;
  const opponent = current?.opponent;
  const reward = current?.reward ?? 0;

  resetAbilities();
  const abilities = getAbilities();
  let selected = $state.raw<Ability>();
  // Cooldowns and the selected teleport bot live outside of $state, so this counter refreshes the views.
  let uiTick = $state(0);
  let taunt = $state(opponent?.type.helloMessage ?? '');
  let autoPlay = $state.raw<AutoPlay>();
  let playRound = 0;

  const waitingForPlayerTurn = $derived(autoPlay?.running ?? false);
  const over = $derived(battle?.isOver() ?? false);
  const victorious = $derived(over && battle?.gameState.getWinner() === battle?.team);

  onMount(() => {
    if (!player) router.navigate('/');
    else if (!scenario) router.navigate('/game');
  });

  $effect(() => {
    battleState.outcome = over ? (victorious ? 'victory' : 'defeat') : undefined;
  });

  onDestroy(() => {
    autoPlay?.dispose();
    battleState.outcome = undefined;
  });

  /** Lets the bots take their turns until the round ends. Replaces the legacy $interval loop. */
  function play(round = battle?.gameState.round ?? 0): void {
    if (!battle) return;
    autoPlay?.dispose();
    playRound = round;
    autoPlay = createAutoPlay(
      () => battle.step(),
      100 * getGameSpeed(),
      () => battle.isOver() || battle.gameState.round !== round,
    );
    autoPlay.start();
  }

  function speedChanged(): void {
    if (autoPlay?.running) play(playRound);
  }

  function pickAction(ability: Ability): void {
    const withSelection = selected as (Ability & { selectedBot?: unknown }) | undefined;
    if (withSelection?.selectedBot) withSelection.selectedBot = undefined;
    selected = ability;
    uiTick++;
  }

  function abilityDisabled(ability: Ability): boolean {
    void uiTick;
    return waitingForPlayerTurn || over || (ability.cooldownLeft ?? 0) > 0;
  }

  function actionPossible(area: Area): boolean {
    void uiTick;
    if (waitingForPlayerTurn || !selected || over) return false;
    return abilityPossible(selected.name, area, (selected as { selectedBot?: Robot }).selectedBot);
  }

  function doAction(area: Area): void {
    if (!battle || !opponent || !player) return;
    if (battle.tacticsPhase) {
      battle.placeBot(area);
      return;
    }
    if (!selected || !actionPossible(area)) return;
    const done = selected.activate(player.name, area.robot as Robot, battle.map, area);
    battle.tick++;
    uiTick++;
    if (done && !battle.isOver()) {
      taunt = opponent.playTurn(battle.enemyTeam, battle.map);
      reduceCooldowns();
      uiTick++;
      play();
    }
  }

  function winMessage(): string {
    if (!battle || !player) return '';
    const base = battle.winMessage();
    return victorious
      ? base + '\n' + player.name + ' earned reward of ' + reward + ' tribs.'
      : base + '\n' + player.name + ' has been defeated from campaign.';
  }

  /** Port of the legacy continueGame: pays the reward and cleans the team for the next battle. */
  function continueGame(): void {
    if (!battle || !player) return;
    const team = battle.team;
    session.money = player.money + reward;
    player.money = session.money;
    team.removeBotsByTypeName('multiplicator');
    team.destroyedBots().forEach((bot) => team.removeBot(bot));
    for (const bot of [...team.robots]) {
      if (bot.hacked) team.removeBot(bot);
      else (bot as Robot).cleanEffects();
    }
    session.roster = [...team.robots];
    router.navigate('/game');
  }
</script>

{#if error}
  <div class="row"><div class="col-xs-12" role="alert">{error}</div></div>
{/if}
{#if battle && opponent && player}
  <div class="row">
    <div class="col-xs-2 battle-info">
      {#each abilities as ability (ability.name)}
        {#if player.level >= ability.levelRequirement}
          <button
            type="button"
            class="ability-button img-circle"
            class:ability-disabled={abilityDisabled(ability)}
            disabled={abilityDisabled(ability)}
            aria-pressed={selected === ability}
            title="{ability.name}: {ability.description}"
            onclick={() => pickAction(ability)}
          >
            <img src={ability.image} alt={ability.name} width="32" height="32" />
          </button>
        {/if}
      {/each}
      <div class="row">
        <h1>{battle.team.name}</h1>
        {#each battle.aliveBots(battle.team) as bot, index (index)}
          <span class="robot-small {(bot as Robot).getTypeClass()}"></span>
        {/each}
      </div>
      <div class="row" style="padding-top: 5px;">
        <SpeedButtons onchange={speedChanged} />
      </div>
      <div class="row margin-left">
        <span><strong>Round {battle.gameState.round}/{battle.gameState.maxRounds}</strong></span>
        {#if battle.tacticsPhase}
          <div class="row">
            <h2>Tactics phase</h2>
            <p style="white-space: pre;">Place your bots on the left side of arena.</p>
            <span style="float: left">Bot to place: </span>
            {#if battle.nextBotToPlace}
              <span class="robot-small {(battle.nextBotToPlace as Robot).getTypeClass()}"></span>
            {/if}
          </div>
        {/if}
        {#if over}
          <div class="row">
            <h2>Game Over!</h2>
            <p style="white-space: pre;">{winMessage()}</p>
            {#if victorious}
              <button onclick={continueGame} class="btn btn-tribetron">Continue Campaign</button>
            {:else}
              <button onclick={() => router.navigate('/')} class="btn btn-tribetron">Continue to Main Menu</button>
            {/if}
          </div>
        {/if}
      </div>
    </div>
    <div class="col-xs-8">
      <BattleBoard map={battle.map} {actionPossible} onAreaClick={doAction} />
    </div>
    <div class="col-xs-2 battle-info">
      <div class="row">
        <h1>{opponent.type.name}</h1>
        <img class="opponent-portrait" src={opponent.type.image} alt={opponent.type.name} /><br />
        <p class="taunt">{taunt}</p>
      </div>
      <div class="row">
        <h1>{battle.enemyTeam.name}</h1>
        {#each battle.aliveBots(battle.enemyTeam) as bot, index (index)}
          <span class="robot-small {(bot as Robot).getTypeClass()}"></span>
        {/each}
      </div>
    </div>
  </div>
{/if}
