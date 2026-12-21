import { afterEach, expect, test, vi } from 'vitest';
import { counterStep, tickCounter } from './counter';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('counterStep moves toward the target without overshooting', () => {
  expect(counterStep(0, 100, 4)).toBe(25);
  expect(counterStep(100, 0, 4)).toBe(75);
  expect(counterStep(99, 100, 10)).toBe(100);
  expect(counterStep(5, 5, 3)).toBe(5);
  expect(counterStep(0, 50, 1)).toBe(50);
});

test('tickCounter counts up gradually and ends on the target', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const values: number[] = [];
  tickCounter(100, 50, (v) => values.push(v), 300);
  vi.advanceTimersByTime(1000);
  expect(values.length).toBeGreaterThan(1);
  expect(values[values.length - 1]).toBe(50);
  expect(values.every((v, i) => i === 0 || v < values[i - 1])).toBe(true);
});

test('tickCounter snaps under reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const values: number[] = [];
  tickCounter(0, 70, (v) => values.push(v));
  expect(values).toEqual([70]);
});

test('tickCounter can be cancelled', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const values: number[] = [];
  const cancel = tickCounter(0, 100, (v) => values.push(v), 300);
  cancel();
  vi.advanceTimersByTime(1000);
  expect(values).toEqual([]);
});
