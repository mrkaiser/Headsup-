import Database from 'better-sqlite3';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface DeckRow {
  slug: string;
  name: string;
  emoji: string;
  description: string;
  wordCount: number;
}

export interface WordRow {
  text: string;
  proper: boolean;
  difficulty: number;
}

const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * `db/words.db` sits next to the project root in dev (server/ -> ..) and next
 * to dist/ in the container (dist/server/ -> ../..). Try both.
 */
function findDatabase(): string {
  const candidates = [
    process.env.WORDS_DB,
    resolve(HERE, '../db/words.db'),
    resolve(HERE, '../../db/words.db'),
  ].filter((p): p is string => Boolean(p));

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }

  throw new Error(
    `words.db not found. Looked in:\n  ${candidates.join('\n  ')}\nRun \`npm run seed\` first.`,
  );
}

export function openDatabase() {
  const db = new Database(findDatabase(), { readonly: true, fileMustExist: true });

  const listDecks = db.prepare(`
    SELECT d.slug, d.name, d.emoji, d.description, COUNT(w.id) AS wordCount
    FROM decks d
    JOIN words w ON w.deck_slug = d.slug
    GROUP BY d.slug
    ORDER BY d.sort_order
  `);

  const totalWords = db.prepare('SELECT COUNT(*) AS n FROM words');

  const wordsForDeck = db.prepare(`
    SELECT text, is_proper AS proper, difficulty
    FROM words
    WHERE deck_slug = ?
    ORDER BY id
  `);

  const allWords = db.prepare(`
    SELECT text, is_proper AS proper, difficulty
    FROM words
    ORDER BY id
  `);

  const toWord = (row: { text: string; proper: number; difficulty: number }): WordRow => ({
    text: row.text,
    proper: row.proper === 1,
    difficulty: row.difficulty,
  });

  return {
    close: () => db.close(),

    decks(): DeckRow[] {
      return listDecks.all() as DeckRow[];
    },

    totalWordCount(): number {
      return (totalWords.get() as { n: number }).n;
    },

    /** Returns null when the slug is unknown. */
    words(slug: string): WordRow[] | null {
      const rows =
        slug === 'everything'
          ? (allWords.all() as { text: string; proper: number; difficulty: number }[])
          : (wordsForDeck.all(slug) as { text: string; proper: number; difficulty: number }[]);

      if (rows.length === 0 && slug !== 'everything') return null;
      return rows.map(toWord);
    },
  };
}

export type Db = ReturnType<typeof openDatabase>;
