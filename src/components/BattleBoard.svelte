<script lang="ts">
  import { fade } from 'svelte/transition';
  import { motionDuration } from '../lib/actions';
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

  /** Last known position of each robot element kind, relative to the table (so scrolling does not matter). */
  const lastPositions = new WeakMap<Robot, Record<string, { x: number; y: number }>>();

  function positionOf(node: HTMLElement): { x: number; y: number } {
    const box = node.getBoundingClientRect();
    const table = node.closest('table')?.getBoundingClientRect();
    return { x: box.left - (table?.left ?? 0), y: box.top - (table?.top ?? 0) };
  }

  /**
   * FLIP animation: a move re-creates the robot in another cell, so the new element starts at the old
   * position (inverse offset via the independent `translate` property, as `transform` is used for scaling)
   * and then transitions to its place. Newly placed robots have no earlier position and are not animated.
   */
  function glide(node: HTMLElement, params: { bot: Robot; kind: string }) {
    const { bot, kind } = params;
    let positions = lastPositions.get(bot);
    if (!positions) {
      positions = {};
      lastPositions.set(bot, positions);
    }
    const now = positionOf(node);
    const before = positions[kind];
    positions[kind] = now;
    const duration = motionDuration(250);
    if (!before || duration === 0 || (before.x === now.x && before.y === now.y)) return;
    node.style.transition = 'none';
    node.style.setProperty('translate', `${before.x - now.x}px ${before.y - now.y}px`);
    node.style.zIndex = '20';
    void node.offsetWidth; // force reflow so the inverse offset is applied before transitioning
    node.style.setProperty('transition', `translate ${duration}ms ease-out`);
    node.style.setProperty('translate', '0px 0px');
    const done = () => {
      node.style.transition = '';
      node.style.removeProperty('translate');
      node.style.zIndex = '';
    };
    node.addEventListener('transitionend', done, { once: true });
    setTimeout(done, duration + 50);
  }

  function botOf(area: Area): Robot | undefined {
    return (area.robot as Robot | null) ?? undefined;
  }
</script>

<!-- The table keeps the class "game": graphics.drawLazer locates cells with "table.game tr". -->
<table class="table-bordered game centered">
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
              <div class="robot {bot.getTypeClass()}" data-bot={bot.type.typeName} use:glide={{ bot, kind: 'robot' }}></div>
              {#if bot.destroyed}<div class="broken" use:glide={{ bot, kind: 'broken' }}></div>{/if}
              {#if !bot.destroyed && bot.stunned > 0}<div class="stunned" use:glide={{ bot, kind: 'stunned' }}></div>{/if}
              {#if !bot.destroyed && bot.shield > 0}<div class="shield" use:glide={{ bot, kind: 'shield' }}></div>{/if}
              <div class="health" use:glide={{ bot, kind: 'health' }}>
                <div
                  class={['health-bar', bot.team.isEnemy && 'health-bar_enemy']}
                  style="width:{bot.calculatePercentageOfHealth()}%;"
                ></div>
              </div>
              {#if bot.damaged > 0}<img class="hit" src="img/hit.png" alt="" out:fade={{ duration: motionDuration(300) }} />{/if}
              {#if bot.beingHealed}<img class="heal" src="img/repair.png" alt="" out:fade={{ duration: motionDuration(300) }} />{/if}
            {/if}
            {#if area.loot}<div class="loot {area.loot.cssName}"></div>{/if}
            {#if area.trap}<div class="trap {area.trap.trapType.cssName}"></div>{/if}
            {#if area.explosion}
              <img class={['explosion', area.bigExplosion && 'explosion_big']} src="img/explosion.png" alt="" />
            {/if}
            {#if area.nuke}<img class="nuke" src="img/nuke.png" alt="" />{/if}
          </td>
        {/each}
      </tr>
    {/each}
  </tbody>
</table>
