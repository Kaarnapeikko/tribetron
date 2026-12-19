<script lang="ts">
  import ModalFrame from '../components/ModalFrame.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';
  import { capitalize, formatDetail } from '../lib/text';

  const router = getRouter();
  const session = getSession();

  const botTypeName = router.params.type ?? '';
  const type = botTypeName === 'avatar' ? session.player?.avatar.type : session.findBotType(botTypeName);
  const details = type ? session.getDetails(type) : [];
  const description = type?.description ?? '';
  const robotClass = botTypeName === 'avatar' ? 'avatar' : botTypeName;

  function close(): void {
    router.navigate(session.scenario ? '/game' : '/');
  }
</script>

<ModalFrame small label="Bot info" onclose={close}>
  <div class="info-popup-bot-info">
    <div class="modal-header">
      <span class="bot-name">{capitalize(botTypeName)}</span>
    </div>
    <div class="modal-body">
      <div class="row">
        <div class="col-xs-5">
          <div class="robot robot-large {robotClass}"></div>
        </div>
        <div class="info-detail col-xs-7">
          {#each details as detail (detail)}
            <p>{formatDetail(detail)}</p>
          {/each}
        </div>
      </div>
      <div class="row">
        <p class="info-detail">{description}</p>
      </div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-tribetron" onclick={close}>Ok</button>
    </div>
  </div>
</ModalFrame>
