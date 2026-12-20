export interface ConfettiParticle {
  /** Horizontal start position, percent of the container width. */
  left: number;
  /** Delay before the particle falls, in base milliseconds (scale with the game speed). */
  delayMs: number;
  /** Fall duration in base milliseconds. */
  durationMs: number;
  /** Horizontal drift in pixels. */
  drift: number;
  /** Edge length in pixels. */
  size: number;
  rotation: number;
  color: string;
}

const COLORS = ['#f9d71c', '#ff5a5f', '#4ecdc4', '#7b68ee', '#9be564', '#ff9f1c'];

/** Small seeded generator so a given seed always produces the same confetti burst. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic confetti burst. Returns no particles for a non-positive count. */
export function generateConfetti(count: number, seed = 40): ConfettiParticle[] {
  const random = seededRandom(seed);
  const particles: ConfettiParticle[] = [];
  for (let i = 0; i < Math.max(0, Math.floor(count)); i++) {
    particles.push({
      left: Math.round(random() * 100),
      delayMs: Math.round(random() * 800),
      durationMs: 1800 + Math.round(random() * 1400),
      drift: Math.round(random() * 160) - 80,
      size: 6 + Math.round(random() * 6),
      rotation: Math.round(random() * 720) - 360,
      color: COLORS[Math.floor(random() * COLORS.length)],
    });
  }
  return particles;
}
