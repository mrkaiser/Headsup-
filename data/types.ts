/** A single card shown to the guesser. */
export interface Word {
  /** The noun exactly as it should appear on screen. */
  text: string;
  /** True for proper nouns (names, titles, brands, places). */
  proper?: true;
  /** 1 = everyone knows it, 2 = fair game, 3 = niche. */
  difficulty: 1 | 2 | 3;
}

export interface Deck {
  slug: string;
  name: string;
  emoji: string;
  description: string;
  words: Word[];
}

/** Metadata returned by the API; the word list is fetched per-deck. */
export interface DeckSummary {
  slug: string;
  name: string;
  emoji: string;
  description: string;
  wordCount: number;
}

/** The synthetic deck that unions every other deck. */
export const EVERYTHING_SLUG = 'everything';
