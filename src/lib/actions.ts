import { getGameSpeed } from './settings';

/** Hold time in milliseconds that counts as a long press on touch screens. */
export const LONG_PRESS_MS = 500;

/**
 * Port of the legacy `ng-info-click` directive: a right click runs the handler instead of opening the browser menu.
 * A long press on a touch screen runs it too, since touch devices have no right click.
 */
export function infoClick(node: HTMLElement, handler: (event: Event) => void): { update(next: (event: Event) => void): void; destroy(): void } {
  let current = handler;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let longPressed = false;
  const cancel = (): void => {
    clearTimeout(timer);
    timer = undefined;
  };
  const onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
    if (longPressed) {
      longPressed = false;
      return;
    }
    current(event);
  };
  const onTouchStart = (event: TouchEvent): void => {
    longPressed = false;
    cancel();
    timer = setTimeout(() => {
      timer = undefined;
      longPressed = true;
      current(event);
    }, LONG_PRESS_MS);
  };
  const onTouchEnd = (event: TouchEvent): void => {
    cancel();
    if (longPressed && event.cancelable) event.preventDefault();
  };
  node.addEventListener('contextmenu', onContextMenu);
  node.addEventListener('touchstart', onTouchStart, { passive: true });
  node.addEventListener('touchend', onTouchEnd);
  node.addEventListener('touchmove', cancel, { passive: true });
  node.addEventListener('touchcancel', cancel);
  return {
    update(next) {
      current = next;
    },
    destroy() {
      cancel();
      node.removeEventListener('contextmenu', onContextMenu);
      node.removeEventListener('touchstart', onTouchStart);
      node.removeEventListener('touchend', onTouchEnd);
      node.removeEventListener('touchmove', cancel);
      node.removeEventListener('touchcancel', cancel);
    },
  };
}

/** Transition duration that collapses to zero when the user prefers reduced motion. */
export function motionDuration(ms: number): number {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}

/**
 * Battle feedback timings in milliseconds. Each base value is scaled by the game speed (larger is slower)
 * and collapses to zero under reduced motion.
 */
export function feedbackTimings(): { floatMs: number; barMs: number; trailDelayMs: number } {
  const speed = getGameSpeed();
  return {
    floatMs: motionDuration(800 * speed),
    barMs: motionDuration(250 * speed),
    trailDelayMs: motionDuration(400 * speed),
  };
}

/** Like `motionDuration`, but also scaled by the game speed so animations keep pace with the turn timing. */
export function scaledMotionDuration(ms: number): number {
  return motionDuration(ms * getGameSpeed());
}

/** Out transition styles for a spent trap: the trap swells and fades like a burst (`t` runs 1 to 0, `u` is `1 - t`). */
export function burstStyle(t: number, u: number): string {
  return `opacity: ${t}; transform: scale(${1 + 1.5 * u}); filter: brightness(${1 + 2 * t});`;
}

/** Out transition styles for picked up loot: it rises, grows and fades like a sparkle. */
export function sparkleStyle(t: number, u: number): string {
  return `opacity: ${t}; transform: scale(${1 + 0.6 * u}); translate: 0 ${-20 * u}px; filter: brightness(${1 + 2 * u});`;
}
