/**
 * Builds db/words.db from the TypeScript deck sources.
 *
 * Run with `npm run seed`. Idempotent: the database file is deleted and
 * rebuilt from scratch every time, so there is no migration state to reason
 * about. Bad data (empty text, duplicates, bad difficulty) aborts the build
 * rather than shipping a broken image.
 */
import Database from 'better-sqlite3';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DECKS } from '../data/decks/index.js';
import { normalizeWord } from '../data/normalize.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DB_PATH = resolve(ROOT, 'db/words.db');

const SCHEMA = `
CREATE TABLE decks (
  slug        TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  emoji       TEXT NOT NULL,
  description TEXT NOT NULL,
  sort_order  INTEGER NOT NULL
);

CREATE TABLE words (
  id         INTEGER PRIMARY KEY,
  deck_slug  TEXT NOT NULL REFERENCES decks(slug),
  text       TEXT NOT NULL,
  is_proper  INTEGER NOT NULL DEFAULT 0,
  difficulty INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 3)
);

CREATE INDEX words_by_deck ON words (deck_slug);
`;

function validate(): void {
  const problems: string[] = [];
  const seen = new Map<string, string>(); // normalized text -> deck slug

  for (const deck of DECKS) {
    if (deck.words.length === 0) {
      problems.push(`deck "${deck.slug}" is empty`);
    }

    for (const word of deck.words) {
      const text = word.text.trim();
      if (!text) {
        problems.push(`deck "${deck.slug}" contains an empty word`);
        continue;
      }
      if (text !== word.text) {
        problems.push(`"${word.text}" (${deck.slug}) has leading/trailing whitespace`);
      }

      const key = normalizeWord(text);
      const owner = seen.get(key);
      if (owner) {
        problems.push(`"${text}" (${deck.slug}) duplicates an entry in "${owner}"`);
      } else {
        seen.set(key, deck.slug);
      }
    }
  }

  const slugs = new Set(DECKS.map((d) => d.slug));
  if (slugs.size !== DECKS.length) {
    problems.push('duplicate deck slugs in the registry');
  }

  if (problems.length > 0) {
    console.error(`Seed aborted — ${problems.length} problem(s) in the deck data:`);
    for (const problem of problems) console.error(`  • ${problem}`);
    process.exit(1);
  }
}

function seed(): void {
  validate();

  mkdirSync(dirname(DB_PATH), { recursive: true });
  rmSync(DB_PATH, { force: true });
  rmSync(`${DB_PATH}-wal`, { force: true });
  rmSync(`${DB_PATH}-shm`, { force: true });

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = DELETE'); // no sidecar files: the DB ships read-only
  db.exec(SCHEMA);

  const insertDeck = db.prepare(
    'INSERT INTO decks (slug, name, emoji, description, sort_order) VALUES (?, ?, ?, ?, ?)',
  );
  const insertWord = db.prepare(
    'INSERT INTO words (deck_slug, text, is_proper, difficulty) VALUES (?, ?, ?, ?)',
  );

  const total = db.transaction(() => {
    let count = 0;
    DECKS.forEach((deck, index) => {
      insertDeck.run(deck.slug, deck.name, deck.emoji, deck.description, index);
      for (const word of deck.words) {
        insertWord.run(deck.slug, word.text, word.proper ? 1 : 0, word.difficulty);
        count += 1;
      }
    });
    return count;
  })();

  db.exec('VACUUM');
  db.close();

  console.log(`Seeded ${total} words across ${DECKS.length} decks -> ${DB_PATH}`);
}

seed();
