// Generates the sound effect clips in public/sfx/ (mono, 8-bit, 11025 Hz WAV).
// No dependencies. The output is original synthesized audio, released under CC0.
// Usage: node scripts/gen-sfx.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 11025;
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sfx');

/** Deterministic noise so regenerated files are identical. */
function makeNoise() {
  let seed = 12345;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x80000000 - 1;
  };
}

/** Builds samples in -1..1 from fn(t, progress). */
function synth(seconds, fn) {
  const n = Math.floor(seconds * RATE);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(i / RATE, i / n);
  return out;
}

function wav(samples) {
  const data = Buffer.alloc(samples.length);
  samples.forEach((v, i) => {
    data[i] = Math.round(128 + Math.max(-1, Math.min(1, v)) * 127);
  });
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const square = (phase) => (Math.sin(phase) >= 0 ? 1 : -1);
const clips = {};

clips.destroyed = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.6, (t, p) => {
    phase += (2 * Math.PI * (300 - 250 * p)) / RATE;
    return (0.5 * square(phase) + 0.4 * noise()) * (1 - p) ** 1.5;
  });
})();

clips.heal = (() => {
  let phase = 0;
  return synth(0.45, (t, p) => {
    phase += (2 * Math.PI * (440 + 440 * p)) / RATE;
    return 0.6 * Math.sin(phase) * Math.sin(Math.PI * p);
  });
})();

clips.stun = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.4, (t, p) => {
    phase += (2 * Math.PI * (180 + 60 * Math.sin(2 * Math.PI * 25 * t))) / RATE;
    return (0.5 * square(phase) + 0.2 * noise()) * (1 - p);
  });
})();

clips.shield = (() => {
  let phase = 0;
  return synth(0.35, (t, p) => {
    phase += (2 * Math.PI * (220 + 660 * p)) / RATE;
    return 0.55 * Math.sin(phase) * Math.min(1, p * 8) * (1 - p);
  });
})();

clips.explosion = (() => {
  const noise = makeNoise();
  let low = 0;
  return synth(0.8, (t, p) => {
    low += (noise() - low) * (0.05 + 0.5 * (1 - p));
    return Math.min(1, low * 4) * (1 - p) ** 2;
  });
})();

clips.click = (() => {
  let phase = 0;
  return synth(0.05, (t, p) => {
    phase += (2 * Math.PI * 900) / RATE;
    return 0.5 * square(phase) * (1 - p) ** 2;
  });
})();

clips.hover = (() => {
  let phase = 0;
  return synth(0.03, (t, p) => {
    phase += (2 * Math.PI * 1500) / RATE;
    return 0.25 * Math.sin(phase) * Math.sin(Math.PI * p);
  });
})();

clips['modal-open'] = (() => {
  let phase = 0;
  return synth(0.15, (t, p) => {
    phase += (2 * Math.PI * (350 + 450 * p)) / RATE;
    return 0.45 * Math.sin(phase) * Math.sin(Math.PI * p);
  });
})();

clips['modal-close'] = (() => {
  let phase = 0;
  return synth(0.15, (t, p) => {
    phase += (2 * Math.PI * (800 - 450 * p)) / RATE;
    return 0.45 * Math.sin(phase) * Math.sin(Math.PI * p);
  });
})();

clips.speed = (() => {
  let phase = 0;
  return synth(0.12, (t, p) => {
    phase += (2 * Math.PI * (p < 0.5 ? 600 : 900)) / RATE;
    return 0.4 * square(phase) * Math.min(1, (1 - p) * 3) * Math.min(1, p * 40);
  });
})();

mkdirSync(outDir, { recursive: true });
for (const [name, samples] of Object.entries(clips)) {
  const file = join(outDir, `${name}.wav`);
  writeFileSync(file, wav(samples));
  console.log(`${file} (${samples.length + 44} bytes)`);
}
