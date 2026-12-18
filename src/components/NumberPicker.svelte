<script lang="ts">
  interface Props {
    value: number;
    min: number;
    max: number;
    step?: number;
    label: string;
  }

  let { value = $bindable(), min, max, step = 1, label }: Props = $props();

  const canDown = $derived(value > min);
  const canUp = $derived(value < max);

  function change(delta: number): void {
    value = Math.min(max, Math.max(min, value + delta));
  }

  function onkeydown(event: KeyboardEvent): void {
    const target: Record<string, number> = {
      ArrowUp: Math.min(max, value + step),
      ArrowRight: Math.min(max, value + step),
      ArrowDown: Math.max(min, value - step),
      ArrowLeft: Math.max(min, value - step),
      Home: min,
      End: max,
    };
    if (!(event.key in target)) return;
    event.preventDefault();
    value = target[event.key];
  }
</script>

<div class="input-group">
  <button type="button" class="input-group-addon" aria-label="Decrease {label}" disabled={!canDown} onclick={() => change(-step)}>-</button>
  <span class="form-control" role="spinbutton" tabindex="0" {onkeydown} aria-label={label} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}>{value}</span>
  <button type="button" class="input-group-addon" aria-label="Increase {label}" disabled={!canUp} onclick={() => change(step)}>+</button>
</div>
