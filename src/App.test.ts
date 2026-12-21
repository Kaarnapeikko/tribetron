import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, expect, test, vi } from 'vitest';
import App from './App.svelte';
import { Router, memoryLocation } from './lib/router.svelte';

test('renders the Tribetron shell with the main screen', () => {
  render(App, { router: new Router(memoryLocation('')) });
  expect(screen.getByRole('heading', { name: 'Tribetron' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Tribetron' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'New Campaign' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Toggle music' })).toBeTruthy();
});

function stubAudio(): string[] {
  const played: string[] = [];
  vi.stubGlobal(
    'Audio',
    class {
      volume = 1;
      currentTime = 0;
      constructor(public src: string) {}
      play() {
        played.push(this.src);
        return Promise.resolve();
      }
      pause() {}
    },
  );
  return played;
}

afterEach(() => vi.unstubAllGlobals());

test('buttons play hover and click sounds only when effects are on', async () => {
  const played = stubAudio();
  render(App, { router: new Router(memoryLocation('')) });
  const button = screen.getByRole('button', { name: 'Toggle music' });
  await fireEvent.mouseOver(button);
  await fireEvent.click(button);
  expect(played.filter((s) => s.includes('sfx/'))).toEqual([]);
  await fireEvent.click(screen.getByRole('button', { name: 'Toggle sound effects' }));
  played.length = 0;
  await fireEvent.mouseOver(screen.getByRole('button', { name: 'Toggle music' }));
  expect(played.map((s) => s.split('/').pop())).toEqual(['hover.wav']);
  await fireEvent.click(screen.getByRole('button', { name: 'Toggle music' }));
  expect(played.map((s) => s.split('/').pop())).toContain('click.wav');
});
