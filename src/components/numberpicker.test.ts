import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import NumberPicker from './NumberPicker.svelte';

test('NumberPicker steps within min and max and disables the buttons at the limits', async () => {
  render(NumberPicker, { value: 4, min: 3, max: 5, step: 1, label: 'Traps' });
  const down = screen.getByRole('button', { name: 'Decrease Traps' });
  const up = screen.getByRole('button', { name: 'Increase Traps' });
  const spin = screen.getByRole('spinbutton', { name: 'Traps' });
  await fireEvent.click(up);
  expect(spin.textContent).toBe('5');
  expect((up as HTMLButtonElement).disabled).toBe(true);
  await fireEvent.click(up);
  expect(spin.textContent).toBe('5');
  await fireEvent.click(down);
  await fireEvent.click(down);
  expect(spin.textContent).toBe('3');
  expect((down as HTMLButtonElement).disabled).toBe(true);
});

test('NumberPicker clamps a step that would pass the limit', async () => {
  render(NumberPicker, { value: 4, min: 0, max: 5, step: 3, label: 'X' });
  await fireEvent.click(screen.getByRole('button', { name: 'Increase X' }));
  expect(screen.getByRole('spinbutton').textContent).toBe('5');
});
