<script lang="ts">
  import { onMount } from 'svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  let error = $state('');
  let ready = $state(false);

  onMount(() => {
    let active = true;
    session
      .enterHub()
      .then((entry) => {
        if (!active) return;
        if (entry === 'no-player') router.navigate('/');
        else if (entry === 'victory') router.navigate('/victory');
        else {
          ready = true;
          if (session.takeLevelUpPending()) router.navigate('/levelup');
        }
      })
      .catch((cause: unknown) => {
        if (active) error = cause instanceof Error ? cause.message : String(cause);
      });
    return () => {
      active = false;
    };
  });

  const scenario = $derived(session.scenario);
  const player = $derived(session.player);

  function enemyBotClass(type: string): string {
    return type === 'unknown' ? type : type + '_enemy';
  }

  function openBotInfo(event: MouseEvent, type: string): void {
    event.preventDefault();
    router.navigate('/botinfo', { type });
  }

  function leaveTo(path: string): void {
    session.leaveHub();
    router.navigate(path);
  }
</script>

{#if error}
  <div class="row"><div class="col-xs-12" role="alert">{error}</div></div>
{/if}
{#if ready && player}
  <div class="row">
    <div class="col-xs-6 player-info">
      <h4>Player: {player.name}</h4>
      <span>Team: {player.team.name} </span><br />
      <span>Money: {session.money} tribs</span><br />
      <span>Level: {player.level}</span>
      {#if session.roster.length > 0}
        <div class="row">
          <strong style="float:left">Roster&nbsp;</strong>
          {#each session.roster as bot, index (index)}
            <span
              class="robot-small {bot.type.typeName}"
              role="img"
              aria-label={bot.type.typeName}
              oncontextmenu={(event) => openBotInfo(event, bot.type.typeName)}
            ></span>
          {/each}
        </div>
      {/if}
      <div>
        <button class="btn btn-tribetron" onclick={() => session.saveGame()}>Save Game</button>
      </div>
    </div>

    <div class="col-xs-6 scenario-info">
      {#if scenario && (scenario.type === 'arena' || scenario.type === 'battle')}
        <div>
          <h3>Next battle</h3>
          <div class="row">
            <h4>{scenario.opponentTeamName}</h4>
            {#each session.opponentRoster as type, index (index)}
              <span
                class="robot-small {enemyBotClass(type)}"
                role="img"
                aria-label={type}
                oncontextmenu={(event) => openBotInfo(event, type)}
              ></span>
            {/each}
          </div>
          <div class="row">
            <strong>Reward: {scenario.reward} tribs</strong>
            <button onclick={() => leaveTo('/shop')} style="float:right; margin-right: 15px;" class="btn btn-tribetron">Shop</button>
          </div>
        </div>
      {:else if scenario?.type === 'pairs'}
        <div class="row">
          <strong>Reward: {scenario.reward} tribs</strong>
          <button onclick={() => leaveTo('/pairs')} style="float:right; margin-right: 15px;" class="btn btn-tribetron">Memory Challenge</button>
        </div>
      {:else if scenario?.type === 'conquest'}
        <div class="row">
          <strong>Reward: {scenario.reward} tribs</strong>
          <button onclick={() => leaveTo('/conquest')} style="float:right; margin-right: 15px;" class="btn btn-tribetron">Conquest</button>
        </div>
      {:else if scenario?.type === 'chess'}
        <div class="row">
          <strong>Reward: {scenario.reward} tribs</strong>
          <button onclick={() => leaveTo('/chess')} style="float:right; margin-right: 15px;" class="btn btn-tribetron">Chess</button>
        </div>
      {:else if scenario?.type === 'venture'}
        <div class="row">
          <strong>{scenario.story ? scenario.story : 'Adventure awaits'}</strong>
          <button onclick={() => leaveTo('/venture')} style="float:right; margin-right: 15px;" class="btn btn-tribetron">Travel</button>
        </div>
      {/if}
    </div>
  </div>
{/if}
