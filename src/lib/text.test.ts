import { expect, test } from 'vitest';
import { capitalize, formatDetail, spacify } from './text';

test('capitalize', () => {
  expect(capitalize('hunter')).toBe('Hunter');
  expect(capitalize(undefined)).toBe('');
});

test('spacify splits camel case and keeps digits and punctuation', () => {
  expect(spacify('meleeDamage: 5')).toBe('melee damage: 5');
  expect(spacify('')).toBe('');
  expect(formatDetail('turnsToExplode: 3')).toBe('Turns to explode: 3');
});
