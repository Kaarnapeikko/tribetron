<script lang="ts">
  import { onMount } from 'svelte';
  import { scaledMotionDuration } from '../lib/actions';
  import { ChessGame, getCssNameForPiece } from '../lib/chess/chessgame.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  const scenario = session.scenario;
  const player = session.player;
  const game = player && scenario?.type === 'chess' ? new ChessGame(scenario.aiOnBlack, player.name, scenario.reward) : undefined;

  onMount(() => {
    if (!player) router.navigate('/');
    else if (!game) router.navigate('/game');
  });

  /** The newest move that ended on the square, so older moves keep their key and do not replay. */
  function moveAt(x: number, y: number) {
    const moves = game?.lastMoves ?? [];
    for (let i = moves.length - 1; i >= 0; i--) {
      if (moves[i].to.x === x && moves[i].to.y === y) return moves[i];
    }
    return undefined;
  }

  function moveClass(x: number, y: number): string {
    const move = moveAt(x, y);
    return move ? (move.captured ? 'chess_capture' : 'chess_move') : '';
  }

  function skip(): void {
    router.navigate('/game');
  }

  function continueGame(): void {
    if (!game?.win) return;
    session.addMoney(game.reward);
    router.navigate('/game');
  }
</script>

{#if game}
  <div class="row">
    <div class="col-xs-6">
      <table class="table-bordered game chess">
        <tbody>
          {#each game.board as row, y (y)}
            <tr>
              {#each row as slot, x (x)}
                <td
                  onclick={() => game.selectPiece(x, y)}
                  class={[game.isMovable(x, y) && 'floor-clickable', (x + y) % 2 !== 0 ? 'bg-white' : 'bg-black']}
                >
                  {#key moveAt(x, y)?.id ?? 0}
                    <div class="robot {getCssNameForPiece(slot)} {moveClass(x, y)}" style:--fx-ms="{scaledMotionDuration(350)}ms"></div>
                  {/key}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="col-xs-6 battle-info">
      <div class="row">
        <h4>Black pieces left</h4>
        {#each game.blackPieces as piece, index (index)}
          <span class="robot-small {getCssNameForPiece(piece)}"></span>
        {/each}
      </div>
      <div class="row">
        <h4>White pieces left</h4>
        {#each game.whitePieces as piece, index (index)}
          <span class="robot-small {getCssNameForPiece(piece)}"></span>
        {/each}
      </div>
      <div class="row">
        <p><strong>Reward</strong>: {game.reward} tribs</p>
        <div class="btn-group">
          <button class="btn btn-tribetron" onclick={skip}>Skip</button>
          <button class="btn btn-tribetron" disabled={!game.win} onclick={continueGame}>Continue</button>
        </div>
        {#if game.gameOver}<p class={!game.win ? 'defeat-shake' : ''} style:--fx-ms="{scaledMotionDuration(500)}ms">{game.overText}</p>{/if}
      </div>
    </div>
  </div>
{/if}
