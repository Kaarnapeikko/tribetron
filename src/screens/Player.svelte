<script lang="ts">
  import ModalFrame from '../components/ModalFrame.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  let playerName = $state('Thunder');
  let teamName = $state('Superions');
  const invalid = $derived(teamName.trim().length < 1 || playerName.trim().length < 1);

  function continueToGame(): void {
    session.startCampaign(playerName, teamName);
    router.navigate('/game');
  }
</script>

<ModalFrame small label="New campaign" onclose={() => router.navigate('/')}>
  <div class="modal-body">
    <div class="form-horizontal">
      <div class="form-group">
        <label for="nameOfPlayer" class="col-sm-2 control-label">Player name</label>
        <div class="col-sm-10">
          <input id="nameOfPlayer" type="text" class="form-control" bind:value={playerName} />
        </div>
      </div>
      <div class="form-group">
        <label for="teamOfPlayer" class="col-sm-2 control-label">Team name</label>
        <div class="col-sm-10">
          <input id="teamOfPlayer" type="text" class="form-control" bind:value={teamName} />
        </div>
      </div>
      <div class="form-group">
        <div class="col-sm-offset-2 col-sm-10">
          <button class="btn btn-tribetron" onclick={() => router.navigate('/')}>Cancel</button>
          <button class="btn btn-tribetron" onclick={continueToGame} disabled={invalid}>Continue</button>
        </div>
      </div>
    </div>
  </div>
</ModalFrame>
