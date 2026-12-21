<script lang="ts">
  import type { Sound } from '../lib/sound.svelte';

  let { sound }: { sound: Sound } = $props();
</script>

<div class="sound-controls">
  <button type="button" class="sound-button" aria-label="Toggle music" aria-pressed={sound.playing} onclick={() => sound.toggle()}>
    <img id="music" class="music" src={sound.icon} alt="" />
  </button>
  <button type="button" class="sound-button sfx-button" aria-label="Toggle sound effects" aria-pressed={sound.effectsOn} onclick={() => sound.toggleEffects()}>
    SFX {sound.effectsOn ? 'on' : 'off'}
  </button>
  <label class="volume">
    Music
    <input type="range" min="0" max="1" step="0.05" aria-label="Music volume" value={sound.musicVolume} oninput={(e) => sound.setMusicVolume(e.currentTarget.valueAsNumber)} />
  </label>
  <label class="volume">
    Effects
    <input type="range" min="0" max="1" step="0.05" aria-label="Effects volume" value={sound.effectsVolume} oninput={(e) => sound.setEffectsVolume(e.currentTarget.valueAsNumber)} />
  </label>
</div>

<style>
  .sound-button {
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
  }
  .sfx-button {
    color: white;
    margin-left: 8px;
    vertical-align: top;
  }
  .volume {
    color: white;
    margin-left: 8px;
    vertical-align: top;
  }
</style>
