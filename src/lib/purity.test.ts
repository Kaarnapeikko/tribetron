import { describe, expect, it } from 'vitest';

// graphics.ts, saveload.ts and settings.ts (audio volumes) are the intended browser boundary (DOM and localStorage).
const sources = import.meta.glob<string>(['./*.ts', '!./*.test.ts', '!./testdoubles.ts', '!./graphics.ts', '!./saveload.ts', '!./settings.ts'], {
  eager: true,
  query: '?raw',
  import: 'default',
});

describe('src/lib purity', () => {
  it.each(Object.keys(sources))('%s has no Angular, underscore or DOM usage', (file) => {
    expect(sources[file]).not.toMatch(/angular|underscore|\bwindow\b|\bdocument\b|localStorage/);
  });
});
