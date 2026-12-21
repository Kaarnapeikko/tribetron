import { BATTLE_ROUTES, HUB_ROUTES } from './router.svelte';

export type MusicTrack = 'menu' | 'battle' | 'shop' | 'pairs' | 'conquest' | 'chess' | 'venture' | 'victory' | 'defeat';
export type BattleOutcome = 'victory' | 'defeat';

/** Track file per name, relative to public/. The menu track is the original Tribetron.mp3. */
export const TRACK_SOURCES: Record<MusicTrack, string> = {
  menu: 'Tribetron.mp3',
  battle: 'music/battle.wav',
  shop: 'music/shop.wav',
  pairs: 'music/pairs.wav',
  conquest: 'music/conquest.wav',
  chess: 'music/chess.wav',
  venture: 'music/venture.wav',
  victory: 'music/victory.wav',
  defeat: 'music/defeat.wav',
};

/** The outcome of the battle on screen, set by the battle screen once it is over. There is no separate defeat route. */
export const battleState = $state<{ outcome?: BattleOutcome }>({});

const MINIGAME_TRACKS = { '/pairs': 'pairs', '/conquest': 'conquest', '/chess': 'chess', '/venture': 'venture' } as const;
const hubRoutes: readonly string[] = HUB_ROUTES;
const battleRoutes: readonly string[] = BATTLE_ROUTES;

/**
 * Picks the music for a route:
 * - /shop: shop
 * - other hub routes (HUB_ROUTES): menu
 * - /victory: victory
 * - /rumble: menu (the original main track). It never reports an outcome, so it stays on the main track
 * - /battle, /custombattle (BATTLE_ROUTES): battle, or victory/defeat once the battle is over
 * - each minigame has its own track: /pairs, /conquest, /chess and /venture
 * - anything else: battle
 */
export function trackForRoute(path: string, outcome?: BattleOutcome): MusicTrack {
  if (path === '/victory') return 'victory';
  if (path === '/shop') return 'shop';
  if (hubRoutes.includes(path) || path === '/rumble') return 'menu';
  if (battleRoutes.includes(path) && outcome) return outcome;
  if (path === '/pairs' || path === '/conquest' || path === '/chess' || path === '/venture') return MINIGAME_TRACKS[path];
  return 'battle';
}
