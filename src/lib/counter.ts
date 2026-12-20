import { scaledMotionDuration } from './actions';

/** Frame interval of the money counter tick in milliseconds. */
export const COUNTER_INTERVAL_MS = 30;

/**
 * Next displayed value when counting from `current` toward `target` in at most `steps` steps.
 * Always moves at least one unit and never overshoots.
 */
export function counterStep(current: number, target: number, steps: number): number {
  const diff = target - current;
  if (diff === 0 || steps <= 1) return target;
  const move = Math.max(1, Math.ceil(Math.abs(diff) / steps));
  return diff > 0 ? Math.min(target, current + move) : Math.max(target, current - move);
}

/**
 * Animates a displayed number toward a target. Calls `onValue` with each intermediate value and returns
 * a cancel function. Under reduced motion the target is applied immediately.
 */
export function tickCounter(from: number, to: number, onValue: (value: number) => void, totalMs = 400): () => void {
  const duration = scaledMotionDuration(totalMs);
  if (duration <= 0 || from === to) {
    onValue(to);
    return () => {};
  }
  const steps = Math.max(1, Math.round(duration / COUNTER_INTERVAL_MS));
  let current = from;
  let remaining = steps;
  const timer = setInterval(() => {
    current = counterStep(current, to, remaining--);
    onValue(current);
    if (current === to) clearInterval(timer);
  }, COUNTER_INTERVAL_MS);
  return () => clearInterval(timer);
}
