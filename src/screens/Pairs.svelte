<script lang="ts">
  import { onMount } from 'svelte';
  import { scaledMotionDuration } from '../lib/actions';
  import { PairsGame } from '../lib/pairs.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  const scenario = session.scenario;
  let error = $state('');
  const game = createGame();

  function createGame(): PairsGame | undefined {
    if (!session.player || scenario?.type !== 'pairs') return undefined;
    try {
      return new PairsGame(session.botTypeNames, scenario.pairs, scenario.maxClicks, scenario.reward);
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
      return undefined;
    }
  }

  onMount(() => {
    if (!session.player) router.navigate('/');
    else if (scenario?.type !== 'pairs') router.navigate('/game');
  });

  /** Restarts a running CSS animation when the card is part of a newer result, without remounting the focusable button. */
  function restartAnimation(node: HTMLElement, id: number | undefined) {
    void id;
    return {
      update() {
        for (const animation of node.getAnimations?.() ?? []) {
          animation.cancel();
          animation.play();
        }
      },
    };
  }

  function pulse(card: PairsGame['rows'][number][number]): string {
    const result = game?.lastResult;
    return result && result.cards.includes(card) ? `${result.kind}_pulse` : '';
  }

  function skip(): void {
    router.navigate('/game');
  }

  function win(): void {
    if (!game?.victory) return;
    session.addMoney(game.reward);
    router.navigate('/game');
  }
</script>

{#if error}
  <div class="row"><div class="col-xs-12" role="alert">{error}</div></div>
{/if}
{#if game}
  <div class="row">
    <div class="col-xs-4 pairs">
      {#each game.rows as row, rowIndex (rowIndex)}
        <div>
          {#each row as card, cardIndex (cardIndex)}
            <button
              type="button"
              class="robot card {card.typeName} {pulse(card)}"
              style:--fx-ms="{scaledMotionDuration(400)}ms"
              aria-label={card.turned ? card.typeName : 'Hidden card'}
              use:restartAnimation={pulse(card) ? game.lastResult?.id : undefined}
              onclick={() => game.click(card)}
            >
              {#if !card.turned}<img src="img/card.png" class="turned-card animate__animated animate__flipInY" alt="" />{/if}
            </button>
          {/each}
        </div>
      {/each}
    </div>

    <div class="col-xs-1"></div>

    <div class="col-xs-4 pairs-info">
      <strong>Pairs left</strong>: {game.pairsLeft} <br />
      <strong>Clicks</strong>: {game.clicks}/{game.maxClicks} <br />
      <strong>Reward</strong>: {game.reward} tribs
      <div class="btn-group">
        <button class="btn btn-tribetron" disabled={game.victory} onclick={skip}>Skip</button>
        <button class="btn btn-tribetron" disabled={!game.victory} onclick={win}>Continue</button>
      </div>
      {#if game.over}
        <p class={!game.victory ? 'defeat-shake' : ''} style:--fx-ms="{scaledMotionDuration(500)}ms">{game.message}</p>
      {/if}
    </div>
  </div>
{/if}
