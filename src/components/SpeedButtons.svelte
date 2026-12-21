<script lang="ts">
  import { canDecreaseSpeed, canIncreaseSpeed, decreaseSpeed, getGameSpeed, increaseSpeed } from '../lib/settings';

  interface Props {
    /** Called with the new speed multiplier after it has changed. */
    onchange?: (speed: number) => void;
  }

  const { onchange }: Props = $props();

  // The settings module is not reactive, so the current speed is mirrored here.
  let speed = $state(getGameSpeed());

  const canDecrease = $derived.by(() => {
    void speed;
    return canDecreaseSpeed();
  });
  const canIncrease = $derived.by(() => {
    void speed;
    return canIncreaseSpeed();
  });

  function change(action: () => void): void {
    action();
    speed = getGameSpeed();
    onchange?.(speed);
  }
</script>

<button class="btn btn-tribetron" data-sound="speed" onclick={() => change(decreaseSpeed)} disabled={!canDecrease}>- Speed</button>
<button class="btn btn-tribetron" data-sound="speed" onclick={() => change(increaseSpeed)} disabled={!canIncrease}>+ Speed</button>
