import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import SpeedButtons from './SpeedButtons.svelte';

test('speed buttons are tagged so the app plays the speed clip instead of click', async () => {
  render(SpeedButtons, {});
  const plus = screen.getByRole('button', { name: '+ Speed' });
  expect(plus.dataset.sound).toBe('speed');
  expect(screen.getByRole('button', { name: '- Speed' }).dataset.sound).toBe('speed');
  await fireEvent.click(plus);
});
