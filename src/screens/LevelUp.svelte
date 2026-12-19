<script lang="ts">
  import ModalFrame from '../components/ModalFrame.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  const result = session.levelUp;
  if (!result) router.navigate('/game');
</script>

{#if result}
  <ModalFrame label="Level up" onclose={() => router.navigate('/game')}>
    <div class="container levelup">
      <div class="row modal-header">
        <div class="col-xs-6"><h2>Level up!</h2></div>
        <div class="col-xs-6"><h3>New level: {result.level}</h3></div>
      </div>
      <div class="modal-body">
        {#if result.tacticsGained}
          <div class="row levelupInfo">
            <div class="col-xs-offset-1 col-xs-10">
              <p>Gained an ability to deploy bots on the battlefield (they are no longer deployed on random locations). Can only deploy on the left side of the battlefield.</p>
            </div>
            <div class="col-xs-1"></div>
          </div>
        {/if}
        {#if result.newAbilities.length > 0}
          <div class="row levelupInfo">
            <div class="col-xs-offset-1 col-xs-3"><strong>New Abilities</strong></div>
            <div class="col-xs-8">
              {#each result.newAbilities as ability (ability.name)}
                <img src={ability.image} class="ability-button img-circle" alt={ability.name} title="{ability.name}: {ability.description}" />
              {/each}
            </div>
            <div class="col-xs-1"></div>
          </div>
        {/if}
        <div class="row levelupInfo">
          <div class="col-xs-3 col-xs-offset-1"><div class="robot avatar"></div></div>
          <div class="col-xs-8">
            <span>Health: <strong>{result.maxHealth}</strong>(+{result.healthBonus})</span>
            <br />
            <span>Damage: <strong>{result.meleeDamage}</strong>(+{result.damageBonus})</span>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-tribetron" onclick={() => router.navigate('/game')}>Ok</button>
      </div>
    </div>
  </ModalFrame>
{/if}
