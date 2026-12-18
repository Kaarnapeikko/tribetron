<script lang="ts">
  import { onDestroy } from 'svelte';
  import NumberPicker from '../components/NumberPicker.svelte';
  import BattleBoard from '../components/BattleBoard.svelte';
  import SpeedButtons from '../components/SpeedButtons.svelte';
  import { createAutoPlay } from '../lib/autoplay.svelte';
  import type { AutoPlay } from '../lib/autoplay.svelte';
  import { setupRumble, validateRumbleOptions } from '../lib/battle.svelte';
  import type { Battle, RumbleOptions } from '../lib/battle.svelte';
  import { getLog } from '../lib/battlelog.svelte';
  import type { Robot } from '../lib/robots/robot.svelte';
  import { getSession } from '../lib/session.svelte';
  import { getGameSpeed } from '../lib/settings';

  const session = getSession();
  const battleLog = getLog();

  let options = $state<RumbleOptions>({ mapWidth: 15, mapHeight: 10, trapAmount: 5, botsPerTeam: 8, randomWalls: 5 });
  let battle = $state.raw<Battle>();
  let autoPlay = $state.raw<AutoPlay>();
  let invalidArguments = $state('');
  let showMapOptions = $state(false);
  let showBattleLog = $state(false);
  let continuousPlay = $state(false);

  const playing = $derived(autoPlay?.running ?? false);
  const over = $derived(battle?.isOver() ?? false);

  const fields: { key: keyof RumbleOptions; label: string; min: number; max: number }[] = [
    { key: 'mapWidth', label: 'Map width', min: 5, max: 15 },
    { key: 'mapHeight', label: 'Map height', min: 5, max: 15 },
    { key: 'botsPerTeam', label: 'Bots per team', min: 1, max: 20 },
    { key: 'trapAmount', label: 'Traps', min: 0, max: 10 },
    { key: 'randomWalls', label: 'Random walls', min: 0, max: 10 },
  ];

  onDestroy(() => autoPlay?.dispose());

  function stop(): void {
    autoPlay?.stop();
  }

  function newGame(): boolean {
    invalidArguments = validateRumbleOptions(options);
    if (invalidArguments) return false;
    stop();
    battleLog.reset();
    battleLog.add('Battle started');
    battle = setupRumble(session, options);
    return true;
  }

  function nextTurn(): void {
    stop();
    battle?.step();
  }

  /** Plays turns until the round changes or the battle ends. */
  function fullTurn(): void {
    stop();
    if (!battle) return;
    const round = battle.gameState.round;
    while (!battle.isOver() && battle.gameState.round === round) battle.step();
  }

  function play(): void {
    const current = battle;
    if (!current) return;
    autoPlay?.dispose();
    const step = (): void => {
      current.step();
      if (current.isOver() && continuousPlay) restart();
    };
    autoPlay = createAutoPlay(step, 100 * getGameSpeed(), () => current.isOver());
    autoPlay.start();
  }

  /** Endless game: a finished battle is replaced by a new one that plays at once. */
  function restart(): void {
    if (newGame()) play();
  }

  function togglePlay(): void {
    if (playing) stop();
    else play();
  }
</script>

<div class="row">
  <button onclick={newGame} class="btn btn-tribetron">New Game</button>
  <SpeedButtons onchange={() => playing && play()} />
  <button onclick={() => (showMapOptions = !showMapOptions)} class="btn btn-tribetron">
    {showMapOptions ? 'Hide' : 'Show'} Map Options
  </button>
</div>

{#if showMapOptions}
  <div class="row rumble-input-number-group form-inline">
    {#each fields as field (field.key)}
      <div class="form-group">
        <span class="aria-label">{field.label}</span>
        <NumberPicker label={field.label} min={field.min} max={field.max} step={1} bind:value={options[field.key]} />
      </div>
    {/each}
  </div>
{/if}
<div class="row">
  <span style="color: red;">{invalidArguments}</span>
</div>
{#if battle}
  <div class="row">
    <div class="col-xs-9 rumble-table-container">
      <BattleBoard map={battle.map} />
      <button class="btn btn-tribetron" onclick={nextTurn} disabled={over}>Next turn</button>
      <button class="btn btn-tribetron" onclick={fullTurn} disabled={over}>Full turn</button>
      <button class="btn btn-tribetron" onclick={togglePlay} disabled={over}>{playing ? 'Pause' : 'Play'}</button>
      <span>{battle.gameState.round}/{battle.gameState.maxRounds}</span>
      {#if playing}
        <span> <label><input type="checkbox" bind:checked={continuousPlay} /> Endless game</label></span>
      {/if}
      <button onclick={() => (showBattleLog = !showBattleLog)} class="btn btn-tribetron">
        {showBattleLog ? 'Hide' : 'Show'} log
      </button>
      {#if showBattleLog}
        <div>
          <textarea class="battle-log" readonly aria-label="Battle log" value={battleLog.log.join('')}></textarea>
        </div>
      {/if}
    </div>

    <div class="col-xs-3 battle-info">
      {#each battle.teams as team (team.name)}
        <div class="row">
          <h1>{team.name}</h1>
          <strong style="float:left">Bots left </strong>
          {#each battle.aliveBots(team) as bot, index (index)}
            <span class="robot-small {(bot as Robot).getTypeClass()}"></span>
          {/each}
        </div>
      {/each}
      {#if over}
        <div class="row">
          <h1>Game Over!</h1>
          <span>{battle.winMessage().replace(/\.$/, '')}</span>
        </div>
      {/if}
    </div>
  </div>
{/if}
