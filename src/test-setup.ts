// jsdom has no Web Animations API, which Svelte transitions use. This stand-in finishes at once.
if (typeof Element !== 'undefined' && !('animate' in Element.prototype)) {
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    writable: true,
    value() {
      const animation = { onfinish: null as (() => void) | null, cancel() {}, finish() {}, currentTime: 0 };
      setTimeout(() => animation.onfinish?.(), 0);
      return animation;
    },
  });
}
