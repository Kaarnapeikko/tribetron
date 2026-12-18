import { render } from '@testing-library/svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { memoryLocation, Router, setRouter } from '../lib/router.svelte';
import Victory from './Victory.svelte';

afterEach(() => {
  setRouter(undefined);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('Victory stops its canvas timer when unmounted', () => {
  vi.useFakeTimers();
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
  setRouter(new Router(memoryLocation('')));
  const { unmount } = render(Victory);
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
