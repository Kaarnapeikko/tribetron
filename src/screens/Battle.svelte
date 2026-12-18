<script lang="ts">
  import CampaignBattle from '../components/CampaignBattle.svelte';
  import { setupArenaBattle } from '../lib/battle.svelte';
</script>

<CampaignBattle setup={setupArenaBattle} />
