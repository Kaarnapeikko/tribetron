import type { Area } from './area.svelte';
import { getGameSpeed } from './settings';
import { motionDuration } from './actions';
import type { GraphicsUtil, ProjectileKind } from './robots/graphics';

export type TimerFn = (callback: () => void, ms: number) => unknown;

const OFFSET = 25;
const BEAM_THICKNESS = 4;
const LUNGE_DISTANCE = 12;
const LUNGE_MS = 120;
const PROJECTILE_MS = 200;
const PROJECTILE_SIZE = 10;

function getTableCell(area: Area): HTMLElement | undefined {
  const row = document.querySelectorAll('table.game tr')[area.yCoord];
  return row?.querySelectorAll('td')[area.xCoord];
}

function createBeam(left: number, top: number, width: number, height: number): HTMLElement {
  const beam = document.createElement('div');
  beam.className = 'lazer-beam';
  beam.setAttribute(
    'style',
    `left: ${left}px; top: ${top}px; width: ${width}px; height: ${height}px;`,
  );
  return beam;
}

function cellCenter(cell: HTMLElement): { x: number; y: number } {
  const rect = cell.getBoundingClientRect();
  return { x: rect.left + OFFSET, y: rect.top + OFFSET };
}

/**
 * Draws attack effects (laser beam, melee lunge, projectiles) over the battle table.
 * The timer is injectable for tests. Durations scale with the game speed and collapse to
 * zero (no effect drawn) when the user prefers reduced motion.
 */
export function createGraphics(timer: TimerFn = setTimeout): GraphicsUtil {
  return {
    drawLazer(fromArea: Area, toArea: Area): void {
      const fromCell = getTableCell(fromArea);
      const toCell = getTableCell(toArea);
      if (!fromCell || !toCell) return;
      const fromRect = fromCell.getBoundingClientRect();
      const toRect = toCell.getBoundingClientRect();
      let beam: HTMLElement;
      if (fromArea.xCoord === toArea.xCoord) {
        const left = fromRect.left + OFFSET;
        const top = Math.min(fromRect.top, toRect.top) + OFFSET + window.pageYOffset;
        const height = Math.abs(fromRect.top - toRect.top) + OFFSET;
        beam = createBeam(left, top, BEAM_THICKNESS, height);
      } else {
        const top = fromRect.top + OFFSET + window.pageYOffset;
        const left = Math.min(fromRect.left, toRect.left) + OFFSET;
        const width = Math.abs(fromRect.left - toRect.left) + OFFSET;
        beam = createBeam(left, top, width, BEAM_THICKNESS);
      }
      document.body.appendChild(beam);
      timer(() => beam.remove(), 100 * getGameSpeed());
    },

    drawLunge(fromArea: Area, toArea: Area): void {
      const duration = motionDuration(LUNGE_MS * getGameSpeed());
      if (duration === 0) return;
      const fromCell = getTableCell(fromArea);
      const toCell = getTableCell(toArea);
      const robot = fromCell?.querySelector<HTMLElement>('.robot');
      if (!fromCell || !toCell || !robot) return;
      const from = cellCenter(fromCell);
      const to = cellCenter(toCell);
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      if (length === 0) return;
      const dx = ((to.x - from.x) / length) * LUNGE_DISTANCE;
      const dy = ((to.y - from.y) / length) * LUNGE_DISTANCE;
      robot.style.transition = `translate ${duration / 2}ms ease-out`;
      robot.style.setProperty('translate', `${dx}px ${dy}px`);
      timer(() => {
        robot.style.setProperty('translate', '0px 0px');
        timer(() => {
          robot.style.removeProperty('translate');
          robot.style.transition = '';
        }, duration / 2);
      }, duration / 2);
    },

    drawProjectile(kind: ProjectileKind, fromArea: Area, toArea: Area): void {
      const duration = motionDuration(PROJECTILE_MS * getGameSpeed());
      if (duration === 0) return;
      const fromCell = getTableCell(fromArea);
      const toCell = getTableCell(toArea);
      if (!fromCell || !toCell) return;
      const from = cellCenter(fromCell);
      const to = cellCenter(toCell);
      const scroll = window.pageYOffset;
      const projectile = document.createElement('div');
      projectile.className = `projectile projectile-${kind}`;
      const half = PROJECTILE_SIZE / 2;
      projectile.setAttribute(
        'style',
        `left: ${from.x - half}px; top: ${from.y + scroll - half}px; width: ${PROJECTILE_SIZE}px; height: ${PROJECTILE_SIZE}px; transition: translate ${duration}ms linear;`,
      );
      document.body.appendChild(projectile);
      void projectile.offsetWidth; // flush so the transition starts from the origin
      projectile.style.setProperty('translate', `${to.x - from.x}px ${to.y - from.y}px`);
      timer(() => projectile.remove(), duration);
    },
  };
}

export const graphics: GraphicsUtil = createGraphics();
