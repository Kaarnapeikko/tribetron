import { expect, test, vi } from 'vitest';
import { feedbackTimings, infoClick, LONG_PRESS_MS, motionDuration, scaledMotionDuration } from './actions';
import { getGameSpeed } from './settings';

test('infoClick prevents the context menu and calls the handler', () => {
  const node = document.createElement('div');
  const handler = vi.fn();
  const action = infoClick(node, handler);
  const event = new MouseEvent('contextmenu', { cancelable: true });
  node.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(handler).toHaveBeenCalledWith(event);

  const next = vi.fn();
  action.update(next);
  node.dispatchEvent(new MouseEvent('contextmenu'));
  expect(next).toHaveBeenCalledOnce();
  expect(handler).toHaveBeenCalledOnce();

  action.destroy();
  node.dispatchEvent(new MouseEvent('contextmenu'));
  expect(next).toHaveBeenCalledOnce();
});

test('motionDuration is zero with reduced motion', () => {
  expect(motionDuration(200)).toBe(200);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  expect(motionDuration(200)).toBe(0);
  vi.unstubAllGlobals();
});

test('infoClick runs the handler on a long touch and not on a short one', () => {
  vi.useFakeTimers();
  const node = document.createElement('div');
  const handler = vi.fn();
  const action = infoClick(node, handler);
  node.dispatchEvent(new Event('touchstart'));
  vi.advanceTimersByTime(LONG_PRESS_MS - 1);
  node.dispatchEvent(new Event('touchend'));
  vi.advanceTimersByTime(LONG_PRESS_MS);
  expect(handler).not.toHaveBeenCalled();

  node.dispatchEvent(new Event('touchstart'));
  vi.advanceTimersByTime(LONG_PRESS_MS);
  expect(handler).toHaveBeenCalledOnce();
  node.dispatchEvent(new Event('touchend'));

  node.dispatchEvent(new Event('touchstart'));
  node.dispatchEvent(new Event('touchmove'));
  vi.advanceTimersByTime(LONG_PRESS_MS);
  expect(handler).toHaveBeenCalledOnce();
  action.destroy();
  vi.useRealTimers();
});

test('feedbackTimings scales with the game speed', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const speed = getGameSpeed();
  expect(feedbackTimings()).toEqual({ floatMs: 800 * speed, barMs: 250 * speed, trailDelayMs: 400 * speed });
  vi.unstubAllGlobals();
});

test('feedbackTimings are zero under reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  expect(feedbackTimings()).toEqual({ floatMs: 0, barMs: 0, trailDelayMs: 0 });
  vi.unstubAllGlobals();
});

test('scaledMotionDuration scales with game speed and is zero with reduced motion', () => {
  const speed = getGameSpeed();
  expect(scaledMotionDuration(100)).toBe(100 * speed);
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  expect(scaledMotionDuration(100)).toBe(0);
  vi.unstubAllGlobals();
});
