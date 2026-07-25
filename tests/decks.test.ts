import { describe, expect, it } from 'vitest';
import { DECKS } from '../data/decks/index.js';
import { normalizeWord } from '../data/normalize.js';

/**
 * The data integrity gate. The seed script runs the same checks and refuses to
 * build the database if any of them fail, so these tests are what tell you
 * *which* entry is at fault while you are editing decks.
 */

const MIN_WORDS_PER_DECK = 100;

describe('deck registry', () => {
  it('has a healthy number of decks', () => {
    expect(DECKS.length).toBeGreaterThanOrEqual(15);
  });

  it('uses unique slugs and avoids the reserved "everything" slug', () => {
    const slugs = DECKS.map((d) => d.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).not.toContain('everything');
  });

  it('gives every deck a name, emoji and description', () => {
    for (const deck of DECKS) {
      expect(deck.name, deck.slug).toBeTruthy();
      expect(deck.emoji, deck.slug).toBeTruthy();
      expect(deck.description, deck.slug).toBeTruthy();
    }
  });

  it('ships at least 2000 cards in total', () => {
    const total = DECKS.reduce((n, deck) => n + deck.words.length, 0);
    expect(total).toBeGreaterThanOrEqual(2000);
  });
});

describe.each(DECKS.map((deck) => [deck.slug, deck] as const))('deck: %s', (_slug, deck) => {
  it(`has at least ${MIN_WORDS_PER_DECK} words`, () => {
    expect(deck.words.length).toBeGreaterThanOrEqual(MIN_WORDS_PER_DECK);
  });

  it('has no empty or untrimmed text', () => {
    for (const word of deck.words) {
      expect(word.text.length, JSON.stringify(word)).toBeGreaterThan(0);
      expect(word.text, JSON.stringify(word)).toBe(word.text.trim());
    }
  });

  it('uses only difficulties 1-3', () => {
    for (const word of deck.words) {
      expect([1, 2, 3], word.text).toContain(word.difficulty);
    }
  });

  it('marks proper nouns with `true` only', () => {
    for (const word of deck.words) {
      if ('proper' in word && word.proper !== undefined) {
        expect(word.proper, word.text).toBe(true);
      }
    }
  });

  it('contains no internal duplicates', () => {
    const seen = new Set<string>();
    const dupes: string[] = [];
    for (const word of deck.words) {
      const key = normalizeWord(word.text);
      if (seen.has(key)) dupes.push(word.text);
      seen.add(key);
    }
    expect(dupes).toEqual([]);
  });
});

describe('cross-deck uniqueness', () => {
  it('never repeats a card between decks', () => {
    const owner = new Map<string, string>();
    const collisions: string[] = [];

    for (const deck of DECKS) {
      for (const word of deck.words) {
        const key = normalizeWord(word.text);
        const existing = owner.get(key);
        if (existing) {
          collisions.push(`"${word.text}" in ${deck.slug} and ${existing}`);
        } else {
          owner.set(key, deck.slug);
        }
      }
    }

    expect(collisions).toEqual([]);
  });
});

describe('proper nouns', () => {
  it('makes up a meaningful share of the library', () => {
    const words = DECKS.flatMap((d) => d.words);
    const proper = words.filter((w) => w.proper).length;
    // The brief asked for plenty of both nouns and proper nouns.
    expect(proper).toBeGreaterThan(words.length * 0.3);
    expect(proper).toBeLessThan(words.length * 0.8);
  });
});
