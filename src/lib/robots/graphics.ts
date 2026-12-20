import type { Area } from '../area.svelte';

/** Robot types that fire a visible projectile. */
export type ProjectileKind = 'cannon' | 'sniper' | 'hunter' | 'cannoneer';

/** Draws effects on the battle field. Injected into robot types so specs can mock it. */
export interface GraphicsUtil {
  drawLazer(fromArea: Area, toArea: Area): void;
  /** Nudges the robot standing on fromArea towards toArea and back. */
  drawLunge(fromArea: Area, toArea: Area): void;
  /** Flies a projectile of the given kind from fromArea to toArea. */
  drawProjectile(kind: ProjectileKind, fromArea: Area, toArea: Area): void;
}

/** GraphicsUtil that draws nothing, for headless use. */
export const noGraphics: GraphicsUtil = {
  drawLazer: () => undefined,
  drawLunge: () => undefined,
  drawProjectile: () => undefined,
};
