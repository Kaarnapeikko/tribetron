import { expect, test, vi } from 'vitest';
import { infoClick, motionDuration } from './actions';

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
