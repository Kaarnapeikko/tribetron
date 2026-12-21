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

/** Plays a list of [frequency, startSeconds] notes as decaying sine tones. */
function notes(seconds, list, noteLength, decay = 6) {
  return synth(seconds, (t) => {
    let v = 0;
    for (const [freq, start] of list) {
      const dt = t - start;
      if (dt >= 0 && dt < noteLength) v += 0.5 * Math.sin(2 * Math.PI * freq * dt) * Math.exp(-decay * dt);
    }
    return v;
  });
}

// Loot pickups: money is a short two-note coin chime, treasure a longer rising arpeggio.
clips['pickup-money'] = notes(0.25, [[988, 0], [1319, 0.07]], 0.2, 12);
clips['pickup-treasure'] = notes(0.6, [[523, 0], [659, 0.08], [784, 0.16], [1047, 0.24], [1319, 0.32]], 0.3, 5);

// Toolkit: a few ratchet clicks (noise bursts) over a low square tone.
clips['pickup-toolkit'] = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.3, (t, p) => {
    const gate = (t * 20) % 1 < 0.3 ? 1 : 0;
    phase += (2 * Math.PI * 140) / RATE;
    return gate * (0.45 * noise() + 0.3 * square(phase)) * (1 - p);
  });
})();

// Shop: buy is a cash-register ding, sell descends, repair is a rising ratchet.
clips.buy = notes(0.4, [[1568, 0], [2093, 0.06]], 0.35, 9);
clips.sell = (() => {
  let phase = 0;
  return synth(0.3, (t, p) => {
    phase += (2 * Math.PI * (880 - 560 * p)) / RATE;
    return 0.5 * Math.sin(phase) * Math.min(1, p * 10) * (1 - p);
  });
})();
clips.repair = (() => {
  const noise = makeNoise();
  let phase = 0;
  return synth(0.45, (t, p) => {
    const gate = (t * (14 + 14 * p)) % 1 < 0.35 ? 1 : 0;
    phase += (2 * Math.PI * (200 + 400 * p)) / RATE;
    return gate * (0.3 * noise() + 0.4 * square(phase)) * (1 - 0.4 * p);
  });
})();

// Not enough money: a low double buzz.
clips['no-money'] = (() => {
  let phase = 0;
  return synth(0.35, (t, p) => {
    phase += (2 * Math.PI * 110) / RATE;
    const gate = (t * 8) % 1 < 0.6 ? 1 : 0;
    return 0.5 * square(phase) * gate * (1 - p * 0.5);
  });
})();

mkdirSync(outDir, { recursive: true });
for (const [name, samples] of Object.entries(clips)) {
  const file = join(outDir, `${name}.wav`);
  writeFileSync(file, wav(samples));
  console.log(`${file} (${samples.length + 44} bytes)`);
}
