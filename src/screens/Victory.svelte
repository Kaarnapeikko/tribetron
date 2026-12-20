<script lang="ts">
  import { onMount } from 'svelte';
  import { motionDuration, scaledMotionDuration } from '../lib/actions';
  import { generateConfetti } from '../lib/confetti';
  import { getRouter } from '../lib/router.svelte';

  const router = getRouter();
  const confetti = motionDuration(1) > 0 ? generateConfetti(40) : [];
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
<div class="confetti" aria-hidden="true">
  {#each confetti as piece, index (index)}
    <span
      class="confetti-piece"
      style:left="{piece.left}%"
      style:width="{piece.size}px"
      style:height="{piece.size}px"
      style:background={piece.color}
      style:--drift="{piece.drift}px"
      style:--spin="{piece.rotation}deg"
      style:animation-delay="{scaledMotionDuration(piece.delayMs)}ms"
      style:--fx-ms="{scaledMotionDuration(piece.durationMs)}ms"
    ></span>
  {/each}
</div>
<div class="victory-message animate__animated animate__bounceIn">
  <span>Victory!</span>
  <br />
  <div class="text-center">
    <button class="btn btn-tribetron" onclick={() => router.navigate('/')}>Continue to Main Menu</button>
  </div>
</div>
