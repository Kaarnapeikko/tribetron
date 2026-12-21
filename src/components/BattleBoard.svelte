<script lang="ts">
  import { fade, scale } from 'svelte/transition';
  import { feedbackTimings, motionDuration, scaledMotionDuration } from '../lib/actions';
  import { EXPLOSION_MS, explosionBaseMs } from '../lib/area.svelte';
  import type { Area, AreaMap } from '../lib/area.svelte';
  import type { Robot } from '../lib/robots/robot.svelte';

  interface Props {
    map: AreaMap;
    /** Marks areas the player can click with the touchable cursor. */
    actionPossible?: (area: Area) => boolean;
    onAreaClick?: (area: Area) => void;
    /** Marks free areas the player may step to with the highlighted floor (venture). */
    isClickable?: (area: Area) => boolean;
  }

  const { map, actionPossible = () => false, onAreaClick, isClickable = () => false }: Props = $props();

  const rows = $derived(Array.from({ length: map.height }, (_, y) => map.getAreasByRow(y)));

  const nukeActive = $derived(rows.some((areas) => areas.some((area) => area.nuke)));

  /** Last known position of each robot, relative to the table (so scrolling does not matter). */
  let lastPositions = new WeakMap<Robot, { x: number; y: number }>();
  /** Offset of a robot that moved in the current render flush; its overlays glide by the same amount. */
  const pendingMoves = new WeakMap<Robot, { dx: number; dy: number } | null>();

  // Layout changes shift table-relative coordinates, so remembered positions are dropped instead of animated.
  function forgetPositions() {
    lastPositions = new WeakMap();
  }

  function positionOf(node: HTMLElement): { x: number; y: number } {
    const box = node.getBoundingClientRect();
    const table = node.closest('table')?.getBoundingClientRect();
    return { x: box.left - (table?.left ?? 0), y: box.top - (table?.top ?? 0) };
  }

  /**
   * FLIP animation: a move re-creates the robot in another cell, so the new element starts at the old
   * position (inverse offset via the independent `translate` property, as `transform` is used for scaling)
   * and then transitions to its place. Only the robot element is measured; its overlays (status, health)
   * mount right after it in the same flush and reuse its offset, so an overlay that appears without a move
   * never animates. A destroyed robot never glides. Newly placed robots have no earlier position and are not animated.
   */
  function glide(node: HTMLElement, params: { bot: Robot; kind: string }) {
    const { bot, kind } = params;
    let offset: { dx: number; dy: number } | null | undefined;
    if (kind === 'robot') {
      const now = positionOf(node);
      const before = lastPositions.get(bot);
      lastPositions.set(bot, now);
      offset = !bot.destroyed && before && (before.x !== now.x || before.y !== now.y) ? { dx: before.x - now.x, dy: before.y - now.y } : null;
      pendingMoves.set(bot, offset);
      queueMicrotask(() => pendingMoves.delete(bot));
    } else {
      offset = pendingMoves.get(bot);
    }
    const duration = motionDuration(250);
    if (!offset || duration === 0) return;
    node.style.transition = 'none';
    node.style.setProperty('translate', `${offset.dx}px ${offset.dy}px`);
    node.style.zIndex = '20';
    void node.offsetWidth; // force reflow so the inverse offset is applied before transitioning
    node.style.setProperty('transition', `translate ${duration}ms ease-out`);
    node.style.setProperty('translate', '0px 0px');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = () => {
      clearTimeout(timer);
      node.removeEventListener('transitionend', onEnd);
      node.style.transition = '';
      node.style.removeProperty('translate');
      node.style.zIndex = '';
    };
    const onEnd = (e: TransitionEvent) => {
      if (e.target === node) done();
    };
    node.addEventListener('transitionend', onEnd);
    timer = setTimeout(done, duration + 50);
    return { destroy: done };
  }

  /** Floating number: rises and fades while the element is removed. */
  function floatUp(_node: Element, params: { duration: number }) {
    return {
      duration: params.duration,
      css: (t: number, u: number) => `opacity: ${t}; translate: 0 ${-30 * u}px;`,
    };
  }

  function botOf(area: Area): Robot | undefined {
    return (area.robot as Robot | null) ?? undefined;
  }
</script>

<svelte:window onresize={forgetPositions} />

<!-- The table keeps the class "game": graphics.drawLazer locates cells with "table.game tr". -->
<table class={['table-bordered game centered', nukeActive && 'nuke_active']} style:--fx-ms="{scaledMotionDuration(EXPLOSION_MS.nuke)}ms">
  <tbody>
    {#each rows as areas, y (y)}
      <tr>
        {#each areas as area (area.xCoord)}
          {@const bot = botOf(area)}
          <td
            class={[area.isWall ? 'wall' : isClickable(area) ? 'floor-clickable' : 'floor', actionPossible(area) && 'touchable']}
            onclick={() => onAreaClick?.(area)}
          >
            {#if bot}
              <div class={['robot', bot.getTypeClass(), bot.hackGlitch && 'hack_glitch', bot.destroyed && 'robot_destroyed']} style:--fx-ms="{scaledMotionDuration(400)}ms" data-bot={bot.type.typeName} use:glide={{ bot, kind: 'robot' }}></div>
              {#if bot.destroyed}<div class="broken" style:--fx-ms="{scaledMotionDuration(500)}ms" use:glide={{ bot, kind: 'broken' }}></div>{/if}
              {#if !bot.destroyed && bot.stunned > 0}<div class="stunned" style:--fx-ms="{scaledMotionDuration(800)}ms" use:glide={{ bot, kind: 'stunned' }}></div>{/if}
              {#if !bot.destroyed && bot.shield > 0}<div
                  class={['shield', bot.shieldBlocked && 'shield_pulse']}
                  style:--fx-ms="{scaledMotionDuration(300)}ms"
                  in:scale={{ duration: scaledMotionDuration(250), start: 0.4 }}
                  out:scale={{ duration: scaledMotionDuration(250), start: 0.4 }}
                  use:glide={{ bot, kind: 'shield' }}
                ></div>{/if}
              {@const timings = feedbackTimings()}
              {@const percent = bot.calculatePercentageOfHealth()}
              <div
                class="health"
                style="--bar-ms:{timings.barMs}ms; --trail-delay:{timings.trailDelayMs}ms;"
                use:glide={{ bot, kind: 'health' }}
              >
                <div class="health-trail" style="width:{percent}%;"></div>
                <div class={['health-bar', bot.team.isEnemy && 'health-bar_enemy']} style="width:{percent}%;"></div>
              </div>
              {#if bot.damaged > 0}<img class="hit" src="img/hit.png" alt="" out:fade={{ duration: motionDuration(300) }} />{/if}
              {#if bot.beingHealed}<img class="heal" src="img/repair.png" alt="" out:fade={{ duration: motionDuration(300) }} />{/if}
              {#if bot.damaged > 0}
                <span class="float-number float-damage" aria-hidden="true" out:floatUp={{ duration: feedbackTimings().floatMs }}>-{bot.damaged}</span>
              {/if}
              {#if bot.healed > 0}
                <span class="float-number float-heal" aria-hidden="true" out:floatUp={{ duration: feedbackTimings().floatMs }}>+{bot.healed}</span>
              {/if}
            {/if}
            {#if area.loot}<div class="loot {area.loot.cssName}"></div>{/if}
            {#if area.trap}<div class="trap {area.trap.trapType.cssName}"></div>{/if}
            {#if area.explosion}
              <img
                class={['explosion', area.bigExplosion && 'explosion_big']}
                style:--fx-ms="{scaledMotionDuration(explosionBaseMs(area.bigExplosion, false))}ms"
                src="img/explosion.png" alt="" />
            {/if}
            {#if area.nuke}<img class="nuke" style:--fx-ms="{scaledMotionDuration(EXPLOSION_MS.nuke)}ms" src="img/nuke.png" alt="" />{/if}
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
