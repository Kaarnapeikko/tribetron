<script lang="ts">
  import { onMount } from 'svelte';
  import { getRouter } from '../lib/router.svelte';

  const router = getRouter();
  let canvas: HTMLCanvasElement;

  const botImages = [
    'colossusbot2', 'cratebot2', 'boxbot', 'lazorbot', 'player', 'titanbot', 'totterbot', 'multiplicatorbot',
    'medicbot', 'nukabot', 'doctorbot2', 'hackerbot', 'megahunterbot', 'robobasic2', 'tauronbot2', 'trapperbot',
    'treasure', 'psychomedicbot2', 'psychobot', 'hottotbot', 'emanatorbot2', 'combinatorAbot2',
  ];

  /** Draws a random bot image at a random spot every 250 ms, as the legacy victory screen did. */
  onMount(() => {
    const context = canvas.getContext('2d');
    if (!context) return;
    const handle = setInterval(() => {
      const image = new Image();
      image.onload = () => {
        context.drawImage(image, Math.floor(Math.random() * canvas.width), Math.floor(Math.random() * canvas.height), 30, 30);
      };
      image.src = 'img/' + botImages[Math.floor(Math.random() * botImages.length)] + '.png';
    }, 250);
    return () => clearInterval(handle);
  });
</script>

<canvas class="victory-canvas" bind:this={canvas}></canvas>
<div class="victory-message animate__animated animate__bounceIn">
  <span>Victory!</span>
  <br />
  <div class="text-center">
    <button class="btn btn-tribetron" onclick={() => router.navigate('/')}>Continue to Main Menu</button>
  </div>
</div>
