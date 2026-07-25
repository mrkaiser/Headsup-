import { describe, expect, it } from 'vitest';
import { mulberry32, orderRound, shuffle } from '../src/game/shuffle.js';

const pool = Array.from({ length: 50 }, (_, i) => `word-${i}`);

describe('shuffle', () => {
  it('is deterministic for a given seed', () => {
    const a = shuffle(pool, mulberry32(42));
    const b = shuffle(pool, mulberry32(42));
    expect(a).toEqual(b);
  });

  it('differs between seeds', () => {
    expect(shuffle(pool, mulberry32(1))).not.toEqual(shuffle(pool, mulberry32(2)));
  });

  it('is a permutation and leaves the input alone', () => {
    const original = pool.slice();
    const out = shuffle(pool, mulberry32(7));
    expect(out).toHaveLength(pool.length);
    expect([...out].sort()).toEqual([...pool].sort());
    expect(pool).toEqual(original);
  });
});

describe('orderRound', () => {
  it('puts every unseen card ahead of every recently-seen one', () => {
    const recent = new Set(['word-0', 'word-1', 'word-2']);
    const ordered = orderRound(pool, (w) => recent.has(w), mulberry32(9));

    const firstStaleAt = ordered.findIndex((w) => recent.has(w));
    const lastFreshAt = ordered.reduce((last, w, i) => (recent.has(w) ? last : i), -1);

    expect(firstStaleAt).toBe(pool.length - recent.size);
    expect(lastFreshAt).toBeLessThan(firstStaleAt);
  });

  it('never drops cards, so a long round cannot run out', () => {
    const ordered = orderRound(pool, () => true, mulberry32(3));
    expect([...ordered].sort()).toEqual([...pool].sort());
  });

  it('is deterministic for a given seed', () => {
    const recent = (w: string) => w.endsWith('7');
    expect(orderRound(pool, recent, mulberry32(11))).toEqual(
      orderRound(pool, recent, mulberry32(11)),
    );
  });
});
