<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { scaledMotionDuration } from '../lib/actions';
  import { tickCounter } from '../lib/counter';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';
  import { capitalize, formatDetail } from '../lib/text';
  import type { RobotType } from '../lib/types';

  const router = getRouter();
  const session = getSession();

  const player = session.player;
  const scenario = session.scenario;
  if (!player || !scenario) router.navigate('/');

  const botTypes = [...session.botTypes].sort((a, b) => (a.levelRequirement ?? 0) - (b.levelRequirement ?? 0));
  let showUnavailable = $state(false);
  let error = $state('');
  let shownMoney = $state(session.money);
  let moneyDirection = $state('');
  let flash = $state('');
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  let cancelTick = () => {};

  $effect(() => {
    const target = session.money;
    const from = untrack(() => shownMoney);
    moneyDirection = target > from ? 'money-up' : target < from ? 'money-down' : '';
    cancelTick();
    cancelTick = tickCounter(from, target, (value) => {
      shownMoney = value;
      if (value === target) moneyDirection = '';
    });
  });

  onDestroy(() => {
    cancelTick();
    clearTimeout(flashTimer);
  });

  function flashBot(typeName: string, kind: 'bought' | 'denied'): void {
    clearTimeout(flashTimer);
    flash = kind + ':' + typeName;
    const ms = scaledMotionDuration(400);
    if (ms <= 0) {
      flash = '';
      return;
    }
    flashTimer = setTimeout(() => (flash = ''), ms);
  }

  const visibleTypes = $derived(
    botTypes.filter((type) => showUnavailable || (type.levelRequirement ?? 0) <= (player?.level ?? 0)),
  );
  const maxRoster = $derived(session.maxRoster);

  function buyBot(type: RobotType): void {
    try {
      session.buyBot(type);
      error = '';
      flashBot(type.typeName, 'bought');
    } catch (cause) {
      error = cause instanceof Error ? cause.message : String(cause);
      flashBot(type.typeName, 'denied');
    }
  }

  function toBattle(): void {
    session.leaveHub();
    router.navigate(scenario?.type === 'battle' ? '/custombattle' : '/battle');
  }
</script>

{#if player}
  <div class="row checkbox">
    <label>
      <input type="checkbox" bind:checked={showUnavailable} /> Show unavailable
    </label>
  </div>
  <div class="row">
    <div class="col-xs-7">
      {#each visibleTypes as botType (botType.typeName)}
        <div
          class="row shop-bot"
          class:shop-bought={flash === 'bought:' + botType.typeName}
          class:shop-denied={flash === 'denied:' + botType.typeName}
        >
          <div class="col-xs-3 shop-bot-bot">
            <button
              type="button"
              class="robot-large touchable {botType.typeName}"
              title="Click to buy"
              aria-label={'Buy ' + botType.typeName}
              onclick={() => buyBot(botType)}
            ></button>
          </div>
          <div class="col-xs-3 shop-bot-stats">
            <span class="shop-bot-name">Class: {capitalize(botType.typeName)}</span><br />
            {#each session.getDetails(botType) as detail (detail)}
              <p class="detail">{formatDetail(detail)}</p>
            {/each}
          </div>
          <div class="col-xs-6 bot-description-shop-container">
            <p class="bot-description-shop">{botType.description}</p>
          </div>
        </div>
      {/each}
    </div>
    <div class="col-xs-offset-1 col-xs-4">
      <div class="row">
        <div>
          <strong style="font-size: 22px" class="money {moneyDirection}">Money: {shownMoney} tribs</strong>
        </div>
        {#if error}
          <div role="alert">{error}</div>
        {/if}
        <div>
          <strong style="float:left; font-size: 20px">Roster (required {maxRoster}): </strong>
          {#each session.roster as bot, index (index)}
            <button
              type="button"
              class="robot-small touchable {bot.type.typeName}"
              aria-label={'Sell or repair ' + bot.type.typeName}
              onclick={() => router.navigate('/sellorrepair', { bot: String(index) })}
            >
              {#if bot.currentHealth < bot.type.maxHealth}
                <img class="repair" src="img/repair.png" alt="Damaged" />
              {/if}
            </button>
          {/each}
        </div>
      </div>
      <div class="row">
        <button disabled={maxRoster > session.roster.length} onclick={toBattle} class="btn btn-tribetron">To Battle</button>
      </div>
    </div>
  </div>
{/if}
