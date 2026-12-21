<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { scaledMotionDuration } from './lib/actions';
  import { browserLocation } from './browser';
  import SoundToggle from './components/SoundToggle.svelte';
  import { createRobotRegistry } from './lib/robots/registry';
  import { graphics } from './lib/graphics';
  import { Router, setRouter } from './lib/router.svelte';
  import { Session, setSession } from './lib/session.svelte';
  import {
    setAttackListener,
    setDestroyedListener,
    setExplosionListener,
    setHealListener,
    setMoveListener,
    setShieldListener,
    setStunListener,
  } from './lib/area.svelte';
  import { Sound, setSound, type SoundEvent } from './lib/sound.svelte';
  import Battle from './screens/Battle.svelte';
  import BotInfo from './screens/BotInfo.svelte';
  import Chess from './screens/Chess.svelte';
  import Conquest from './screens/Conquest.svelte';
  import CustomBattle from './screens/CustomBattle.svelte';
  import Game from './screens/Game.svelte';
  import Help from './screens/Help.svelte';
  import Jump from './screens/Jump.svelte';
  import LevelUp from './screens/LevelUp.svelte';
  import Main from './screens/Main.svelte';
  import Pairs from './screens/Pairs.svelte';
  import Player from './screens/Player.svelte';
  import Rumble from './screens/Rumble.svelte';
  import SellOrRepair from './screens/SellOrRepair.svelte';
  import Shop from './screens/Shop.svelte';
  import Venture from './screens/Venture.svelte';
  import Victory from './screens/Victory.svelte';

  interface Props {
    router?: Router;
    session?: Session;
  }

  const props: Props = $props();
  const router = untrack(() => props.router ?? new Router(browserLocation));
  const session = untrack(
    () => props.session ?? new Session({ registry: createRobotRegistry({ graphics }) }),
  );

  setRouter(router);
  setSession(session);
  const sound = new Sound(
    () => new Audio(import.meta.env.BASE_URL + 'Tribetron.mp3'),
    (src) => new Audio(import.meta.env.BASE_URL + src),
  );
  setSound(sound);
  const title = 'Tribetron';

  /** The enabled button under an event target, or null. data-sound="none" opts out, any other value names the click event. */
  function soundButton(target: EventTarget | null): HTMLButtonElement | null {
    const button = target instanceof Element ? target.closest('button') : null;
    return button && !button.disabled && button.dataset.sound !== 'none' ? button : null;
  }

  function onDocumentClick(event: MouseEvent): void {
    const button = soundButton(event.target);
    if (button) sound.play((button.dataset.sound as SoundEvent | undefined) ?? 'click');
  }

  function onDocumentOver(event: MouseEvent): void {
    const button = soundButton(event.target);
    if (button && !(event.relatedTarget instanceof Node && button.contains(event.relatedTarget))) sound.play('hover');
  }

  onMount(() => {
    router.start();
    document.addEventListener('click', onDocumentClick);
    document.addEventListener('mouseover', onDocumentOver);
    setMoveListener((robot) => sound.playMove(robot.type.moveSound));
    setAttackListener((robot) => sound.playAttack(robot.type.attackSound));
    setDestroyedListener((robot) => sound.play('destroyed', robot.type.destroyedSound));
    setHealListener((robot) => sound.play('heal', robot.type.healSound));
    setStunListener((robot) => sound.play('stun', robot.type.stunSound));
    setShieldListener((robot) => sound.play('shield', robot.type.shieldSound));
    setExplosionListener((robot) => sound.play('explosion', robot.type.explosionSound));
    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('mouseover', onDocumentOver);
      setExplosionListener(undefined);
      setShieldListener(undefined);
      setStunListener(undefined);
      setHealListener(undefined);
      setDestroyedListener(undefined);
      setAttackListener(undefined);
      setMoveListener(undefined);
      router.dispose();
    };
  });
</script>

<main>
  <div class="title" role="img" aria-label={title} in:fly={{ y: -30, duration: scaledMotionDuration(600) }}></div>
  <h1 class="sr-only">{title}</h1>
  <SoundToggle {sound} />
  <div class="container">
    {#key router.path + JSON.stringify(router.params)}
      <div class="route" in:fade={{ duration: scaledMotionDuration(150) }}>
        {#if router.path === '/'}
          <Main />
        {:else if router.path === '/game'}
          <Game />
        {:else if router.path === '/shop'}
          <Shop />
        {:else if router.path === '/player'}
          <Player />
        {:else if router.path === '/levelup'}
          <LevelUp />
        {:else if router.path === '/sellorrepair'}
          <SellOrRepair />
        {:else if router.path === '/botinfo'}
          <BotInfo />
        {:else if router.path === '/help'}
          <Help />
        {:else if router.path === '/jump'}
          <Jump />
        {:else if router.path === '/battle'}
          <Battle />
        {:else if router.path === '/custombattle'}
          <CustomBattle />
        {:else if router.path === '/rumble'}
          <Rumble />
        {:else if router.path === '/pairs'}
          <Pairs />
        {:else if router.path === '/venture'}
          <Venture />
        {:else if router.path === '/conquest'}
          <Conquest />
        {:else if router.path === '/victory'}
          <Victory />
        {:else if router.path === '/chess'}
          <Chess />
        {/if}
      </div>
    {/key}
  </div>
</main>
