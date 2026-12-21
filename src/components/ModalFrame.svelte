<script lang="ts">
  import { onMount } from 'svelte';
  import type { Snippet } from 'svelte';
  import { fade, scale } from 'svelte/transition';
  import { scaledMotionDuration } from '../lib/actions';
  import { getSound } from '../lib/sound.svelte';

  interface Props {
    small?: boolean;
    /** Accessible name of the dialog. */
    label?: string;
    /** Called when the user presses Escape. */
    onclose?: () => void;
    children: Snippet;
  }

  let { small = false, label = 'Dialog', onclose, children }: Props = $props();
  let dialog: HTMLDivElement;
  const sound = getSound();

  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  onMount(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.focus();
    sound?.play('modalOpen');
    return () => {
      sound?.play('modalClose');
      previous?.focus();
    };
  });

  function onkeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      onclose?.();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector));
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
</script>

<div
  bind:this={dialog}
  class="modal-dialog"
  class:modal-sm={small}
  role="dialog"
  aria-modal="true"
  aria-label={label}
  tabindex="-1"
  {onkeydown}
  in:scale|global={{ start: 0.92, duration: scaledMotionDuration(180) }}
  out:fade={{ duration: scaledMotionDuration(120) }}
>
  <div class="modal-content">
    {@render children()}
  </div>
</div>
