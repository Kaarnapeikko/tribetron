<script lang="ts">
  import { onMount } from 'svelte';
  import { scaledMotionDuration } from '../lib/actions';
  import { Conquest } from '../lib/conquest.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  const scenario = session.scenario;
  const reward = scenario?.type === 'conquest' ? scenario.reward : 0;
  const conquest = session.player && scenario?.type === 'conquest' ? new Conquest(scenario.width, scenario.height) : undefined;
  let over = $state(false);
  let win = $state(false);

  const overText = $derived(
    win
      ? 'You have won this conquest, collect your reward and continue campaign'
      : 'Your defeat is shameful but campaign can still be continued',
  );

  onMount(() => {
    if (!session.player) router.navigate('/');
    else if (!conquest) router.navigate('/game');
  });

  function select(piece: Parameters<Conquest['select']>[0]): void {
    if (!conquest || over) return;
    if (conquest.select(piece)) {
      win = conquest.getAmountOfPieces(true) > conquest.getAmountOfPieces(false);
      over = true;
    }
  }

  function captureClass(piece: Parameters<Conquest['select']>[0]): string {
    if (!conquest) return '';
    if (conquest.capturedPieces.includes(piece)) return 'capture_flip';
    return conquest.placedPieces.includes(piece) ? 'capture_place' : '';
  }

  function skip(): void {
    router.navigate('/game');
  }

  function continueGame(): void {
    if (!win) return;
    session.addMoney(reward);
    router.navigate('/game');
  }
</script>

{#if conquest}
  <div class="row">
    <div class="col-xs-8">
      <table class="table-bordered game conquest">
        <tbody>
          {#each conquest.rows as row, y (y)}
            <tr>
              {#each row as piece, x (x)}
                <td class={['floor', conquest.isSelectable(piece, true) && 'floor-clickable']} onclick={() => select(piece)}>
                  {#key captureClass(piece) ? (conquest.pieceMoveIds.get(piece) ?? 0) : 0}
                    <div class="robot {piece.getClass()} {captureClass(piece)}" style:--fx-ms="{scaledMotionDuration(400)}ms"></div>
                  {/key}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="col-xs-offset-1 col-xs-3 pairs-info">
      <p><strong>Pieces player:</strong> {conquest.getAmountOfPieces(true)}</p>
      <p><strong>Pieces opponent:</strong> {conquest.getAmountOfPieces(false)}</p>
      <p><strong>Reward</strong>: {reward} tribs</p>
      <div class="btn-group">
        <button class="btn btn-tribetron" onclick={skip}>Skip</button>
        <button class="btn btn-tribetron" disabled={!win} onclick={continueGame}>Continue</button>
      </div>
      {#if over}
        <p class={!win ? 'defeat-shake' : ''} style:--fx-ms="{scaledMotionDuration(500)}ms">{overText}</p>
      {/if}
    </div>
  </div>
{/if}
