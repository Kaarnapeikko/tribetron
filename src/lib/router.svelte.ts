import { SvelteSet, SvelteURLSearchParams } from 'svelte/reactivity';

/** Where the router reads and writes the current location. The browser version lives in src/browser.ts. */
export interface LocationAdapter {
  read(): string;
  write(hash: string): void;
  replace(hash: string): void;
  listen(callback: () => void): () => void;
}

export const HUB_ROUTES = ['/', '/game', '/shop', '/player', '/levelup', '/sellorrepair', '/botinfo', '/help'] as const;
export const BATTLE_ROUTES = ['/rumble', '/battle', '/custombattle'] as const;
/** Routes of screens that are not ported yet. They render a placeholder that links back to the hub. */
export const PLACEHOLDER_ROUTES = [
  '/pairs',
  '/venture',
  '/conquest',
  '/victory',
  '/chess',
] as const;

export type HubRoute = (typeof HUB_ROUTES)[number];
export type PlaceholderRoute = (typeof PLACEHOLDER_ROUTES)[number];
export type Params = Record<string, string>;

const known: readonly string[] = [...HUB_ROUTES, ...BATTLE_ROUTES, ...PLACEHOLDER_ROUTES];

export function parseHash(hash: string): { path: string; params: Params } {
  const raw = hash.replace(/^#/, '');
  const [pathPart, query = ''] = raw.split('?', 2);
  const params: Params = {};
  new SvelteURLSearchParams(query).forEach((value, key) => {
    params[key] = value;
  });
  return { path: pathPart || '/', params };
}

export function buildHash(path: string, params: Params = {}): string {
  const query = new SvelteURLSearchParams(params).toString();
  return '#' + path + (query ? '?' + query : '');
}

export class Router {
  path = $state('/');
  params = $state<Params>({});
  private stop?: () => void;

  constructor(private location: LocationAdapter) {
    this.sync();
  }

  /** Starts listening to location changes. Call dispose to stop. */
  start(): void {
    this.stop?.();
    this.stop = this.location.listen(() => this.sync());
    this.sync();
  }

  dispose(): void {
    this.stop?.();
    this.stop = undefined;
  }

  navigate(path: string, params: Params = {}): void {
    this.location.write(buildHash(path, params));
    this.sync();
  }

  private sync(): void {
    const { path, params } = parseHash(this.location.read());
    if (!known.includes(path)) {
      this.location.replace(buildHash('/'));
      this.path = '/';
      this.params = {};
      return;
    }
    this.path = path;
    this.params = params;
  }
}

/** Location kept in memory, for tests. */
export function memoryLocation(initial = ''): LocationAdapter & { listeners: Set<() => void> } {
  let hash = initial;
  const listeners = new SvelteSet<() => void>();
  return {
    listeners,
    read: () => hash,
    write: (next) => {
      hash = next;
      listeners.forEach((cb) => cb());
    },
    replace: (next) => {
      hash = next;
    },
    listen: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}

let router: Router | undefined;

export function setRouter(next: Router | undefined): void {
  router = next;
}

export function getRouter(): Router {
  if (!router) throw new Error('Router not initialised');
  return router;
}
