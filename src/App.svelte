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
    setHackListener,
    setHealListener,
    setMineListener,
    setMoveListener,
    setShieldBlockListener,
    setShieldListener,
    setSpawnListener,
    setStunListener,
    setTeleportListener,
    setTrapListener,
  } from './lib/area.svelte';
  import { Sound } from './lib/sound.svelte';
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
  const title = 'Tribetron';

  onMount(() => {
    router.start();
    setMoveListener((robot) => sound.playMove(robot.type.moveSound));
    setAttackListener((robot) => sound.playAttack(robot.type.attackSound));
    setDestroyedListener((robot) => sound.play('destroyed', robot.type.destroyedSound));
    setHealListener((robot) => sound.play('heal', robot.type.healSound));
    setStunListener((robot) => sound.play('stun', robot.type.stunSound));
    setShieldListener((robot) => sound.play('shield', robot.type.shieldSound));
    setExplosionListener((robot) => sound.play('explosion', robot.type.explosionSound));
    setShieldBlockListener((robot) => sound.play('shieldBlock', robot.type.shieldBlockSound));
    setHackListener((robot) => sound.play('hack', robot.type.hackSound));
    setTeleportListener((robot) => sound.play('teleport', robot.type.teleportSound));
    setTrapListener((robot) => sound.play('trap', robot.type.trapSound));
    setSpawnListener((robot) => sound.play('spawn', robot.type.spawnSound));
    setMineListener((robot) => sound.play('mine', robot.type.mineSound));
    return () => {
      setMineListener(undefined);
      setSpawnListener(undefined);
      setTrapListener(undefined);
      setTeleportListener(undefined);
      setHackListener(undefined);
      setShieldBlockListener(undefined);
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
