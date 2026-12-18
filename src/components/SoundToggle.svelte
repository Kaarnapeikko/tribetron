<script lang="ts">
  import type { Sound } from '../lib/sound.svelte';

  let { sound }: { sound: Sound } = $props();
</script>

<div class="sound-controls">
  <button type="button" class="sound-button" aria-label="Toggle music" aria-pressed={sound.playing} onclick={() => sound.toggle()}>
    <img id="music" class="music" src={sound.icon} alt="" />
  </button>
</div>

<style>
  .sound-button {
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
  }
</style>
