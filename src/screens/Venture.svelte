<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import BattleBoard from '../components/BattleBoard.svelte';
  import SpeedButtons from '../components/SpeedButtons.svelte';
  import { motionDuration } from '../lib/actions';
  import { createAutoPlay } from '../lib/autoplay.svelte';
  import type { AutoPlay } from '../lib/autoplay.svelte';
  import type { Robot } from '../lib/robots/robot.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';
  import { getGameSpeed } from '../lib/settings';
  import { Venture } from '../lib/venture.svelte';

  const router = getRouter();
  const session = getSession();

  const player = session.player;
  const scenario = session.scenario;
  const venture = player && scenario?.type === 'venture' ? new Venture(session, player, scenario) : undefined;

  let monsters: AutoPlay | undefined;
  let messageTimer: ReturnType<typeof setTimeout> | undefined;

  onMount(() => {
    if (!player) router.navigate('/');
    else if (!venture) router.navigate('/game');
  });

  onDestroy(() => {
    monsters?.dispose();
    clearTimeout(messageTimer);
  });

  // The message fades away after a moment, as the legacy $timeout did.
  $effect(() => {
    void venture?.messageCount;
    if (venture?.message === undefined) return;
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => venture.clearMessage(), 700 * getGameSpeed());
  });

  function move(x: number, y: number): void {
    if (!venture?.playerMove(x, y)) return;
    monsters?.dispose();
    monsters = createAutoPlay(
      () => {
        if (!venture.stepMonsters()) monsters?.stop();
      },
      venture.monsterInterval,
      () => !venture.monstersTurnPlaying,
    );
    monsters.start();
  }

  function onKeydown(event: KeyboardEvent): void {
    const direction = Venture.direction(event.key);
    const area = venture?.playerArea();
    if (!direction || !area || !venture?.canPlayerMove()) return;
    event.preventDefault();
    move(area.xCoord + direction[0], area.yCoord + direction[1]);
  }

  function continueCampaign(): void {
    (player?.avatar as Robot | undefined)?.reset();
    router.navigate('/game');
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if venture && player}
  <div class="centered">
    <div class="row adventure">
      <BattleBoard map={venture.map} isClickable={(area) => venture.isClickable(area)} onAreaClick={(area) => move(area.xCoord, area.yCoord)} />
      {#if venture.message}
        <div class="venture-message" transition:fade={{ duration: motionDuration(300) }}><span>{venture.message}</span></div>
      {/if}
      <div class="text-center">
        <SpeedButtons />
      </div>
    </div>
    <div class="row text-center">
      {#if venture.ventureOver}
        <button class="btn btn-tribetron" onclick={continueCampaign}>Continue Campaign</button>
      {/if}
      {#if player.avatar.destroyed}
        <button class="btn btn-tribetron" onclick={() => router.navigate('/')}>Continue to Main Menu</button>
      {/if}
    </div>
  </div>
{/if}
