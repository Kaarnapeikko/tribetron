<!-- Testing cheat (issue #60): may be removed or hidden later. -->
<script lang="ts">
  import ModalFrame from '../components/ModalFrame.svelte';
  import { getRouter } from '../lib/router.svelte';
  import { getSession } from '../lib/session.svelte';

  const router = getRouter();
  const session = getSession();

  let scenarios = $state<string[]>([]);
  let error = $state('');

  session.listScenarios().then(
    (names) => (scenarios = names),
    (e: unknown) => (error = e instanceof Error ? e.message : String(e)),
  );

  async function jump(name: string): Promise<void> {
    try {
      await session.jumpToScenario(name);
      router.navigate('/game');
    } catch (e) {
      error = e instanceof Error ? e.message : String(e);
    }
  }
</script>

<ModalFrame label="Jump to scenario" onclose={() => router.navigate('/')}>
  <div class="container">
    <div class="modal-header">
      <h2>Jump to scenario</h2>
    </div>
    <div class="modal-body">
      <p>Starts a new campaign at the chosen scenario with 5000 trib and the matching level.</p>
      {#if error}<p role="alert">{error}</p>{/if}
      {#each scenarios as name (name)}
        <button class="btn btn-tribetron" onclick={() => jump(name)}>{name}</button>
      {/each}
    </div>
    <div class="modal-footer">
      <button class="btn btn-tribetron" onclick={() => router.navigate('/')}>Cancel</button>
    </div>
  </div>
</ModalFrame>
