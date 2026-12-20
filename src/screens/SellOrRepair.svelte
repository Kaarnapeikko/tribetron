<script lang="ts">
  import { onDestroy } from 'svelte';
  import { scaledMotionDuration } from '../lib/actions';
  import ModalFrame from '../components/ModalFrame.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession, repairPrice, sellPrice } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  const bot = session.roster[Number(router.params.bot)];
  if (!bot) router.navigate('/shop');

  const repair = $derived(bot ? repairPrice(bot) : 0);
  const sell = $derived(bot ? sellPrice(bot) : 0);
  const cannotRepair = $derived(!bot || session.money < repair || bot.currentHealth >= bot.type.maxHealth);

  let feedback = $state<'' | 'repaired' | 'sold'>('');
  let timer: ReturnType<typeof setTimeout> | undefined;

  onDestroy(() => clearTimeout(timer));

  /** Shows a brief cue, then returns to the shop. Navigates immediately under reduced motion. */
  function finish(kind: 'repaired' | 'sold'): void {
    const ms = scaledMotionDuration(250);
    if (ms <= 0) {
      router.navigate('/shop');
      return;
    }
    feedback = kind;
    timer = setTimeout(() => router.navigate('/shop'), ms);
  }

  function repairBot(): void {
    if (feedback) return;
    if (bot) session.repairBot(bot);
    finish('repaired');
  }

  function sellBot(): void {
    if (feedback) return;
    if (bot) session.sellBot(bot);
    finish('sold');
  }
</script>

{#if bot}
  <ModalFrame small label="Sell or repair" onclose={() => router.navigate('/shop')}>
    <div class="btn-group repair-shop" class:repaired={feedback === 'repaired'} class:sold={feedback === 'sold'} role="group" aria-label="Sell or repair">
      <button style="width: 30%;" type="button" class="btn btn-tribetron" onclick={() => router.navigate('/shop')}>Cancel</button>
      <button style="width: 40%;" type="button" class="btn btn-tribetron" onclick={repairBot} disabled={cannotRepair || !!feedback}>Repair ({repair})</button>
      <button style="width: 30%;" type="button" class="btn btn-tribetron" onclick={sellBot} disabled={!!feedback}>Sell ({sell})</button>
    </div>
  </ModalFrame>
{/if}
