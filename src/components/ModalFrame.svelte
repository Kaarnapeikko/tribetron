<script lang="ts">
  import type { Snippet } from 'svelte';

  let { small = false, children }: { small?: boolean; children: Snippet } = $props();
</script>

<div class="modal-dialog" class:modal-sm={small}>
  <div class="modal-content">
    {@render children()}
  </div>
</div>
