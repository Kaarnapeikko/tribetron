/** Port of the legacy `ng-info-click` directive: a right click runs the handler instead of opening the browser menu. */
export function infoClick(node: HTMLElement, handler: (event: MouseEvent) => void): { update(next: (event: MouseEvent) => void): void; destroy(): void } {
  let current = handler;
  const listener = (event: MouseEvent): void => {
    event.preventDefault();
    current(event);
  };
  node.addEventListener('contextmenu', listener);
  return {
    update(next) {
      current = next;
    },
    destroy() {
      node.removeEventListener('contextmenu', listener);
    },
  };
}

/** Transition duration that collapses to zero when the user prefers reduced motion. */
export function motionDuration(ms: number): number {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}
