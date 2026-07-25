import type { Word } from './types.js';

/**
 * Compact constructors for deck files. Lowercase `c` = common noun,
 * `p` = proper noun; the digit is the difficulty (1 easy … 3 niche).
 *
 *   c1('Elephant')            -> { text: 'Elephant', difficulty: 1 }
 *   p2('The Godfather')       -> { text: 'The Godfather', proper: true, difficulty: 2 }
 */
export const c1 = (text: string): Word => ({ text, difficulty: 1 });
export const c2 = (text: string): Word => ({ text, difficulty: 2 });
export const c3 = (text: string): Word => ({ text, difficulty: 3 });

export const p1 = (text: string): Word => ({ text, proper: true, difficulty: 1 });
export const p2 = (text: string): Word => ({ text, proper: true, difficulty: 2 });
export const p3 = (text: string): Word => ({ text, proper: true, difficulty: 3 });
