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

// Attack clips, one per attack style (see README "Sound effects").

clips.laser = (() => {
  let phase = 0;
  return synth(0.22, (t, p) => {
    phase += (2 * Math.PI * (2400 * (1 - p) ** 2 + 350)) / RATE;
    return 0.6 * square(phase) * (1 - p) ** 1.2 + 0.25 * Math.sin(phase * 0.5) * (1 - p);
  });
})();

clips.cannon = (() => {
  const noise = makeNoise();
  let low = 0;
  let phase = 0;
  return synth(0.45, (t, p) => {
    low += (noise() - low) * 0.25;
    phase += (2 * Math.PI * (140 * (1 - p) + 45)) / RATE;
    return (0.8 * Math.sin(phase) + 1.5 * low) * Math.min(1, p * 60) * (1 - p) ** 2.2;
  });
})();

clips.clang = (() => {
  const noise = makeNoise();
  return synth(0.35, (t, p) => {
    const ring =
      Math.sin(2 * Math.PI * 520 * t) + 0.7 * Math.sin(2 * Math.PI * 1370 * t) + 0.5 * Math.sin(2 * Math.PI * 2260 * t);
    return (0.28 * ring + (p < 0.03 ? 0.5 * noise() : 0)) * Math.exp(-7 * p);
  });
})();

clips.stab = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.15, (t, p) => {
    phase += (2 * Math.PI * (1800 - 1400 * p)) / RATE;
    return (0.45 * Math.sin(phase) + 0.35 * noise()) * (1 - p) ** 2;
  });
})();

clips.blast = (() => {
  const noise = makeNoise();
  let low = 0;
  return synth(0.4, (t, p) => {
    low += (noise() - low) * (0.1 + 0.6 * (1 - p));
    return Math.min(1, low * 3.5) * Math.min(1, p * 80) * (1 - p) ** 1.8;
  });
})();

clips.shot = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.2, (t, p) => {
    phase += (2 * Math.PI * (900 * (1 - p) + 200)) / RATE;
    return (0.6 * noise() + 0.4 * Math.sin(phase)) * Math.exp(-9 * p);
  });
})();

clips.radiation = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.4, (t, p) => {
    phase += (2 * Math.PI * (120 + 40 * Math.sin(2 * Math.PI * 14 * t))) / RATE;
    const crackle = noise() > 0.85 ? noise() : 0;
    return (0.45 * square(phase) + 0.5 * crackle) * Math.sin(Math.PI * p) ** 0.7;
  });
})();

clips.smash = (() => {
  const noise = makeNoise();
  let low = 0;
  let phase = 0;
  return synth(0.4, (t, p) => {
    low += (noise() - low) * 0.15;
    phase += (2 * Math.PI * (90 * (1 - p) + 40)) / RATE;
    return (0.9 * Math.sin(phase) + 1.2 * low) * Math.min(1, p * 100) * Math.exp(-6 * p);
  });
})();

mkdirSync(outDir, { recursive: true });
for (const [name, samples] of Object.entries(clips)) {
  const file = join(outDir, `${name}.wav`);
  writeFileSync(file, wav(samples));
  console.log(`${file} (${samples.length + 44} bytes)`);
}
