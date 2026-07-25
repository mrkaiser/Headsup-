/** Deterministic shuffling, so a round can be reproduced from its seed. */

/** Small, fast, well-distributed PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates. Returns a new array; the input is untouched. */
export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * Orders a deck for one round: everything the group has not seen recently
 * comes first (shuffled), then the recently-seen remainder (also shuffled).
 *
 * The round is bounded by the clock rather than by the card count, so we never
 * truncate — running past the fresh cards is better than running out of cards.
 */
export function orderRound<T>(
  pool: readonly T[],
  isRecent: (item: T) => boolean,
  rng: () => number,
): T[] {
  const fresh: T[] = [];
  const stale: T[] = [];
  for (const item of pool) (isRecent(item) ? stale : fresh).push(item);
  return [...shuffle(fresh, rng), ...shuffle(stale, rng)];
}
