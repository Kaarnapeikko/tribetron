import { BATTLE_ROUTES, HUB_ROUTES } from './router.svelte';

export type MusicTrack = 'menu' | 'battle' | 'minigame' | 'venture' | 'victory' | 'defeat';
export type BattleOutcome = 'victory' | 'defeat';

/** Track file per name, relative to public/. The menu track is the original Tribetron.mp3. */
export const TRACK_SOURCES: Record<MusicTrack, string> = {
  menu: 'Tribetron.mp3',
  battle: 'music/battle.wav',
  minigame: 'music/minigame.wav',
  venture: 'music/venture.wav',
  victory: 'music/victory.wav',
  defeat: 'music/defeat.wav',
};

/** The outcome of the battle on screen, set by the battle screen once it is over. There is no separate defeat route. */
export const battleState = $state<{ outcome?: BattleOutcome }>({});

const hubRoutes: readonly string[] = HUB_ROUTES;
const battleRoutes: readonly string[] = BATTLE_ROUTES;
const minigameRoutes: readonly string[] = ['/pairs', '/conquest', '/chess'];

/**
 * Picks the music for a route:
 * - hub routes (HUB_ROUTES): menu
 * - /victory: victory
 * - /rumble, /battle, /custombattle (BATTLE_ROUTES): battle, or victory/defeat once the battle is over
 * - /venture: venture
 * - /pairs, /conquest, /chess (the other minigames): minigame
 * - anything else: battle
 */
export function trackForRoute(path: string, outcome?: BattleOutcome): MusicTrack {
  if (path === '/victory') return 'victory';
  if (hubRoutes.includes(path)) return 'menu';
  if (battleRoutes.includes(path) && outcome) return outcome;
  if (path === '/venture') return 'venture';
  if (minigameRoutes.includes(path)) return 'minigame';
  return 'battle';
}
