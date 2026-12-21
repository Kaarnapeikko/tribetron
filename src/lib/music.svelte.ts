import { BATTLE_ROUTES, HUB_ROUTES } from './router.svelte';

export type MusicTrack = 'menu' | 'battle' | 'victory' | 'defeat';
export type BattleOutcome = 'victory' | 'defeat';

/** Track file per name, relative to public/. The menu track is the original Tribetron.mp3. */
export const TRACK_SOURCES: Record<MusicTrack, string> = {
  menu: 'Tribetron.mp3',
  battle: 'music/battle.wav',
  victory: 'music/victory.wav',
  defeat: 'music/defeat.wav',
};

/** The outcome of the battle on screen, set by the battle screen once it is over. There is no separate defeat route. */
export const battleState = $state<{ outcome?: BattleOutcome }>({});

const hubRoutes: readonly string[] = HUB_ROUTES;
const battleRoutes: readonly string[] = BATTLE_ROUTES;

/** Picks the music for a route. A finished battle plays its victory or defeat track. */
export function trackForRoute(path: string, outcome?: BattleOutcome): MusicTrack {
  if (path === '/victory') return 'victory';
  if (hubRoutes.includes(path)) return 'menu';
  if (battleRoutes.includes(path) && outcome) return outcome;
  return 'battle';
}
