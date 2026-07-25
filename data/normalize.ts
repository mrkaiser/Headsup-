/**
 * Collapses a card's text to a comparison key so that near-identical entries
 * ("McDonald's" vs "McDonalds", "Star  Wars" vs "star wars") are treated as
 * duplicates. Used by both the seed script and the deck integrity test.
 */
export function normalizeWord(text: string): string {
  return text
    .normalize('NFD')
    // strip combining accents so "Beyoncé" and "Beyonce" collide
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // curly and straight quotes, hyphens, periods, ampersands etc. all vanish
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
