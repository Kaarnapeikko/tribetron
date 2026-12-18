import type { LocationAdapter } from './lib/router.svelte';

/** Hash location of the browser window. */
export const browserLocation: LocationAdapter = {
  read: () => window.location.hash,
  write: (hash) => {
    window.location.hash = hash;
  },
  replace: (hash) => {
    window.history.replaceState(null, '', hash);
  },
  listen: (callback) => {
    window.addEventListener('hashchange', callback);
    return () => window.removeEventListener('hashchange', callback);
  },
};
