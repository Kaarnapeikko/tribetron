import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import App from './App.svelte';
import { Router, memoryLocation } from './lib/router.svelte';

test('renders the Tribetron shell with the main screen', () => {
  render(App, { router: new Router(memoryLocation('')) });
  expect(screen.getByRole('heading', { name: 'Tribetron' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Tribetron' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'New Campaign' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Toggle music' })).toBeTruthy();
});
