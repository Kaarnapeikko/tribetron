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

clips.shieldBlock = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.15, (t, p) => {
    phase += (2 * Math.PI * 1200) / RATE;
    return (0.5 * square(phase) + 0.3 * noise()) * (1 - p) ** 3;
  });
})();

clips.hack = (() => {
  let phase = 0;
  return synth(0.3, (t, p) => {
    phase += (2 * Math.PI * (500 + 400 * (Math.floor(p * 12) % 3))) / RATE;
    return 0.45 * square(phase) * (1 - p);
  });
})();

clips.teleport = (() => {
  let phase = 0;
  return synth(0.4, (t, p) => {
    phase += (2 * Math.PI * (1400 - 1100 * p + 80 * Math.sin(2 * Math.PI * 30 * t))) / RATE;
    return 0.5 * Math.sin(phase) * Math.sin(Math.PI * p);
  });
})();

clips.trap = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.25, (t, p) => {
    const tick = p < 0.4 ? 0 : 1;
    phase += (2 * Math.PI * (tick ? 700 : 350)) / RATE;
    const local = tick ? (p - 0.4) / 0.6 : p / 0.4;
    return (0.5 * square(phase) + 0.2 * noise()) * (1 - local) ** 2;
  });
})();

clips.spawn = (() => {
  let phase = 0;
  return synth(0.3, (t, p) => {
    phase += (2 * Math.PI * (300 + 500 * p ** 0.5)) / RATE;
    return 0.5 * Math.sin(phase) * Math.min(1, p * 10) * (1 - p) ** 0.7;
  });
})();

mkdirSync(outDir, { recursive: true });
for (const [name, samples] of Object.entries(clips)) {
  const file = join(outDir, `${name}.wav`);
  writeFileSync(file, wav(samples));
  console.log(`${file} (${samples.length + 44} bytes)`);
}
