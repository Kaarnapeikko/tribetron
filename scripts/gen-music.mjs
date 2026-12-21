// Generates the music loops in public/music/ (mono, 8-bit, 11025 Hz WAV): battle, shop, pairs, conquest, chess, venture, victory and defeat.
// No dependencies and fully deterministic. The output is original synthesized music, released under CC0.
// The menu track is the existing public/Tribetron.mp3 and is not touched here.
// Usage: node scripts/gen-music.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 11025;
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'music');

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);
const square = (phase) => (phase % 1 < 0.5 ? 1 : -1);
const triangle = (phase) => 4 * Math.abs((phase % 1) - 0.5) - 1;

function makeNoise() {
  let seed = 4242;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x80000000 - 1;
  };
}

/**
 * Renders a track. `notes` are [startBeat, lengthBeats, midi, voice, gain] with voice "lead" (square),
 * "bass" (triangle) or "hat" (noise burst, midi ignored).
 */
function render(bpm, beats, notes) {
  const secondsPerBeat = 60 / bpm;
  const out = new Float64Array(Math.floor(beats * secondsPerBeat * RATE));
  const noise = makeNoise();
  for (const [start, length, midi, voice, gain] of notes) {
    const from = Math.floor(start * secondsPerBeat * RATE);
    const count = Math.floor(length * secondsPerBeat * RATE);
    for (let i = 0; i < count && from + i < out.length; i++) {
      const t = i / RATE;
      const p = i / count;
      const env = Math.min(1, i / 60) * (1 - p) ** (voice === 'hat' ? 3 : 0.6);
      let v;
      if (voice === 'lead') v = square(freq(midi) * t);
      else if (voice === 'bass') v = triangle(freq(midi) * t);
      else v = noise();
      out[from + i] += v * gain * env;
    }
  }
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

const tracks = {};

// Battle: 4 bars in A minor at 150 bpm (6.4 s), driving bass, hats and an arpeggio lead. Loops.
tracks.battle = (() => {
  const notes = [];
  const roots = [45, 41, 43, 40]; // A F G E
  const minor = [0, 3, 7, 12];
  roots.forEach((root, bar) => {
    for (let beat = 0; beat < 4; beat++) {
      const at = bar * 4 + beat;
      notes.push([at, 0.5, root, 'bass', 0.5], [at + 0.5, 0.5, root + 12, 'bass', 0.35]);
      notes.push([at, 0.25, 0, 'hat', 0.22], [at + 0.5, 0.25, 0, 'hat', 0.15]);
    }
    for (let step = 0; step < 16; step++) {
      const chord = bar === 1 || bar === 2 ? [0, 4, 7, 12] : minor;
      notes.push([bar * 4 + step / 4, 0.25, root + 24 + chord[step % 4], 'lead', 0.16]);
    }
  });
  return render(150, 16, notes);
})();

// Shop: cheerful 4 bar F major shuffle at 140 bpm (about 6.9 s), used by /shop. Loops.
tracks.shop = (() => {
  const notes = [];
  const roots = [41, 46, 48, 41]; // F Bb C F
  const melody = [0, 4, 7, 9, 12, 9, 7, 4];
  roots.forEach((root, bar) => {
    for (let beat = 0; beat < 4; beat++) {
      notes.push([bar * 4 + beat, 0.5, beat % 2 ? root + 7 : root, 'bass', 0.45]);
      notes.push([bar * 4 + beat + 0.5, 0.15, 0, 'hat', 0.08]);
    }
    for (let step = 0; step < 8; step++) {
      if (step % 4 === 3) continue;
      notes.push([bar * 4 + step / 2, 0.5, root + 24 + melody[(step + bar * 2) % 8], 'lead', 0.14]);
    }
  });
  return render(140, 16, notes);
})();

// Pairs: light 4 bar C major bounce at 120 bpm (8 s), used by /pairs. Loops.
tracks.pairs = (() => {
  const notes = [];
  const roots = [48, 45, 53, 55]; // C A F G
  const melody = [0, 4, 7, 4, 12, 7, 4, 7];
  roots.forEach((root, bar) => {
    for (let beat = 0; beat < 4; beat++) {
      notes.push([bar * 4 + beat, 0.5, beat % 2 ? root + 7 : root, 'bass', 0.4]);
    }
    notes.push([bar * 4 + 2, 0.15, 0, 'hat', 0.1], [bar * 4 + 3.5, 0.15, 0, 'hat', 0.1]);
    for (let step = 0; step < 8; step++) {
      notes.push([bar * 4 + step / 2, 0.5, root + 24 + melody[(step + bar) % 8], 'lead', 0.14]);
    }
  });
  return render(120, 16, notes);
})();

// Conquest: martial 4 bar E minor march at 132 bpm (about 7.3 s), used by /conquest. Loops.
tracks.conquest = (() => {
  const notes = [];
  const roots = [40, 36, 43, 38]; // E C G D
  const fanfare = [0, 0, 7, 0, 10, 7, 3, 7];
  roots.forEach((root, bar) => {
    for (let beat = 0; beat < 4; beat++) {
      notes.push([bar * 4 + beat, 0.4, root, 'bass', 0.5]);
      notes.push([bar * 4 + beat, 0.2, 0, 'hat', beat % 2 ? 0.2 : 0.1]);
    }
    for (let step = 0; step < 8; step++) {
      if (step % 4 === 3) continue;
      notes.push([bar * 4 + step / 2, 0.4, root + 24 + fanfare[(step + bar) % 8], 'lead', 0.15]);
    }
  });
  return render(132, 16, notes);
})();

// Chess: calm, thoughtful 4 bar G major pattern at 110 bpm (about 8.7 s), used by /chess. Loops.
tracks.chess = (() => {
  const notes = [];
  const roots = [43, 40, 36, 38]; // G E C D
  const pattern = [0, 7, 4, 7, 12, 7, 4, 7];
  roots.forEach((root, bar) => {
    notes.push([bar * 4, 4, root, 'bass', 0.45]);
    for (let step = 0; step < 8; step++) {
      notes.push([bar * 4 + step / 2, 1, root + 24 + pattern[step], 'lead', 0.12]);
    }
  });
  return render(110, 16, notes);
})();

// Venture: slow, moody D minor wander at 110 bpm (about 8.7 s), used by /venture. Loops.
tracks.venture = (() => {
  const notes = [];
  const roots = [38, 34, 36, 33]; // D Bb C A
  const scale = [0, 3, 7, 10, 12, 10, 7, 3];
  roots.forEach((root, bar) => {
    notes.push([bar * 4, 4, root, 'bass', 0.5], [bar * 4, 4, root + 7, 'bass', 0.25]);
    for (let step = 0; step < 4; step++) {
      notes.push([bar * 4 + step, 1.5, root + 24 + scale[(step * 2 + bar) % 8], 'lead', 0.15]);
    }
    notes.push([bar * 4 + 1, 0.2, 0, 'hat', 0.08], [bar * 4 + 3, 0.2, 0, 'hat', 0.08]);
  });
  return render(110, 16, notes);
})();

// Victory: ascending C major fanfare ending on a held chord (4.8 s).
tracks.victory = (() => {
  const notes = [];
  const run = [60, 64, 67, 72, 67, 72, 76, 79];
  run.forEach((midi, i) => notes.push([i * 0.5, 0.5, midi, 'lead', 0.3], [i * 0.5, 0.5, midi - 24, 'bass', 0.4]));
  [72, 76, 79, 84].forEach((midi) => notes.push([4, 4, midi, 'lead', 0.18]));
  notes.push([4, 4, 36, 'bass', 0.5]);
  return render(100, 8, notes);
})();

// Defeat: slow descending A minor line over a low drone (7.5 s).
tracks.defeat = (() => {
  const notes = [];
  const line = [76, 74, 72, 69, 68, 64, 57];
  line.forEach((midi, i) => notes.push([i, i === line.length - 1 ? 3 : 1, midi, 'lead', 0.28]));
  notes.push([0, 5, 33, 'bass', 0.55], [5, 5, 32, 'bass', 0.55]);
  return render(80, 10, notes);
})();

mkdirSync(outDir, { recursive: true });
for (const [name, samples] of Object.entries(tracks)) {
  const file = join(outDir, `${name}.wav`);
  writeFileSync(file, wav(samples));
  console.log(`${file} (${samples.length + 44} bytes)`);
}
