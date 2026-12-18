<script lang="ts">
  import { getRouter } from '../lib/router.svelte';

  const router = getRouter();
</script>

<div class="row">
  <div class="col-xs-12 centered">
    <p>This screen ({router.path.slice(1)}) is not available in the new build yet.</p>
    <button class="btn btn-tribetron" onclick={() => router.navigate('/')}>Back to menu</button>
  </div>
</div>
