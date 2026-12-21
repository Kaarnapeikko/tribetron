<script lang="ts">
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();
  session.reset();

  let videoShown = $state(false);
  let loadError = $state('');

  function loadGame(): void {
    try {
      session.loadGame();
      router.navigate('/game');
    } catch (error) {
      loadError = error instanceof Error ? error.message : String(error);
    }
  }
</script>

<div class="row">
  <div class="col-xs-12 centered">
    <button class="btn btn-tribetron" onclick={() => router.navigate('/player')}>New Campaign</button>
    <button class="btn btn-tribetron" onclick={() => router.navigate('/rumble')}>New Rumble</button>
    <button class="btn btn-tribetron" onclick={loadGame} disabled={session.hasNoSave()}>Load Game</button>
    <button class="btn btn-tribetron" onclick={() => router.navigate('/jump')}>Jump to scenario</button>
    <button class="btn btn-tribetron" onclick={() => router.navigate('/help')}>Help</button>
  </div>
</div>
{#if loadError}
  <div class="row"><div class="col-xs-12 centered" role="alert">{loadError}</div></div>
{/if}
<div class="row">
  <div class="col-xs-12 battle-image centered">
    {#if videoShown}
      <iframe
        title="Tutorial video"
        width="560"
        height="315"
        src="https://www.youtube.com/embed/IvXx1uRfhOw"
        frameborder="0"
        allowfullscreen
      ></iframe>
    {:else}
      <button type="button" class="video-button" title="Watch tutorial video" onclick={() => (videoShown = true)}>
        <img src="img/battle-image.png" alt="Watch tutorial video" />
      </button>
    {/if}
  </div>
</div>

<style>
  .video-button {
    background: none;
    border: 0;
    padding: 0;
  }
</style>
