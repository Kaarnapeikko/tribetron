import { createRawSnippet } from 'svelte';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { expect, test, vi } from 'vitest';
import ModalFrame from './ModalFrame.svelte';
import { SOUND_KEY } from '../lib/sound.svelte';

const children = createRawSnippet(() => ({
  render: () => '<div><button>First</button><button>Last</button></div>',
}));

test('ModalFrame is a modal dialog with a name and takes focus', () => {
  render(ModalFrame, { label: 'Help', children });
  const dialog = screen.getByRole('dialog', { name: 'Help' });
  expect(dialog.getAttribute('aria-modal')).toBe('true');
  expect(document.activeElement).toBe(dialog);
});

test('ModalFrame calls onclose on Escape', async () => {
  const onclose = vi.fn();
  render(ModalFrame, { label: 'Help', onclose, children });
  await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(onclose).toHaveBeenCalledOnce();
});

test('ModalFrame keeps Tab focus inside the dialog', async () => {
  render(ModalFrame, { children });
  const first = screen.getByRole('button', { name: 'First' });
  const last = screen.getByRole('button', { name: 'Last' });
  const dialog = screen.getByRole('dialog');
  last.focus();
  await fireEvent.keyDown(last, { key: 'Tab' });
  expect(document.activeElement).toBe(first);
  await fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });
  expect(document.activeElement).toBe(last);
  expect(dialog.contains(document.activeElement)).toBe(true);
});

test('ModalFrame restores focus to the previous element on unmount', () => {
  const trigger = document.createElement('button');
  document.body.appendChild(trigger);
  trigger.focus();
  const { unmount } = render(ModalFrame, { children });
  expect(document.activeElement).not.toBe(trigger);
  unmount();
  expect(document.activeElement).toBe(trigger);
  trigger.remove();
});

test('ModalFrame plays modalOpen on mount and modalClose on unmount', () => {
  const play = vi.fn();
  const context = new Map([[SOUND_KEY, { play }]]);
  const { unmount } = render(ModalFrame, { props: { children }, context });
  expect(play).toHaveBeenCalledExactlyOnceWith('modalOpen');
  unmount();
  expect(play).toHaveBeenLastCalledWith('modalClose');
});
