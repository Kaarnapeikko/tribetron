<script lang="ts">
  import CampaignBattle from '../components/CampaignBattle.svelte';
  import { setupCustomBattle } from '../lib/battle.svelte';
</script>

<CampaignBattle setup={setupCustomBattle} />
