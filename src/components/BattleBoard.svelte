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
              <div class="robot {bot.getTypeClass()}" data-bot={bot.type.typeName}></div>
              {#if bot.destroyed}<div class="broken"></div>{/if}
              {#if !bot.destroyed && bot.stunned > 0}<div class="stunned"></div>{/if}
              {#if !bot.destroyed && bot.shield > 0}<div class="shield"></div>{/if}
              <div class="health">
                <div
                  class={['health-bar', bot.team.isEnemy && 'health-bar_enemy']}
                  style="width:{bot.calculatePercentageOfHealth()}%;"
                ></div>
              </div>
              {#if bot.damaged > 0}<img class="hit" src="img/hit.png" alt="" out:fade={{ duration: motionDuration(300) }} />{/if}
              {#if bot.beingHealed}<img class="heal" src="img/repair.png" alt="" out:fade={{ duration: motionDuration(300) }} />{/if}
            {/if}
            {#if area.loot}<div class="loot {(area.loot as { cssName: string }).cssName}"></div>{/if}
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
