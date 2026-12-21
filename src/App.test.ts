import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { expect, test, vi } from 'vitest';
import App from './App.svelte';
import { Router, memoryLocation } from './lib/router.svelte';

test('renders the Tribetron shell with the main screen', () => {
  render(App, { router: new Router(memoryLocation('')) });
  expect(screen.getByRole('heading', { name: 'Tribetron' })).toBeTruthy();
  expect(screen.getByRole('img', { name: 'Tribetron' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'New Campaign' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Toggle music' })).toBeTruthy();
});

test('music follows the route without restarting on the same track', async () => {
  const played: { src: string; play: ReturnType<typeof vi.fn> }[] = [];
  class FakeAudio {
    currentTime = 0;
    volume = 1;
    loop = false;
    play = vi.fn();
    pause = vi.fn();
    constructor(public src: string) {
      played.push(this);
    }
  }
  vi.stubGlobal('Audio', FakeAudio);
  try {
    const router = new Router(memoryLocation(''));
    render(App, { router });
    await fireEvent.click(screen.getByRole('button', { name: 'Toggle music' }));
    expect(played).toHaveLength(1);
    expect(played[0].src).toContain('Tribetron.mp3');
    router.navigate('/help');
    await tick();
    expect(played).toHaveLength(1);
    expect(played[0].play).toHaveBeenCalledOnce();
    router.navigate('/victory');
    await tick();
    expect(played).toHaveLength(2);
    expect(played[1].src).toContain('music/victory.wav');
  } finally {
    vi.unstubAllGlobals();
  }
});
