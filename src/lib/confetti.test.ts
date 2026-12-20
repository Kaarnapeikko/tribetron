import { expect, test } from 'vitest';
import { generateConfetti } from './confetti';

test('is deterministic for a seed and differs between seeds', () => {
  expect(generateConfetti(10, 1)).toEqual(generateConfetti(10, 1));
  expect(generateConfetti(10, 1)).not.toEqual(generateConfetti(10, 2));
});

test('produces the requested count with values in range, none for zero or negative', () => {
  const particles = generateConfetti(50);
  expect(particles).toHaveLength(50);
  for (const p of particles) {
    expect(p.left).toBeGreaterThanOrEqual(0);
    expect(p.left).toBeLessThanOrEqual(100);
    expect(p.durationMs).toBeGreaterThan(0);
    expect(p.color).toMatch(/^#/);
  }
  expect(generateConfetti(0)).toEqual([]);
  expect(generateConfetti(-3)).toEqual([]);
});
