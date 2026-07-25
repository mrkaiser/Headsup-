import { createHash } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { Db } from '../db.js';

const EVERYTHING = {
  slug: 'everything',
  name: 'Everything',
  emoji: '🎲',
  description: 'Every card from every deck, all shuffled together.',
};

/** Deck content is fixed at build time, so a content hash is a perfect ETag. */
function etagFor(payload: unknown): string {
  return `"${createHash('sha1').update(JSON.stringify(payload)).digest('base64url')}"`;
}

const DIFFICULTIES = new Set([1, 2, 3]);

function parseDifficulty(raw: unknown): Set<number> | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  const wanted = raw
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((n) => DIFFICULTIES.has(n));
  return wanted.length > 0 ? new Set(wanted) : null;
}

export function registerDeckRoutes(app: FastifyInstance, db: Db): void {
  app.get('/api/healthz', async () => ({ ok: true, words: db.totalWordCount() }));

  app.get('/api/decks', async (request, reply) => {
    const decks = db.decks();
    const payload = {
      decks: [...decks, { ...EVERYTHING, wordCount: db.totalWordCount() }],
    };

    const etag = etagFor(payload);
    reply.header('Cache-Control', 'public, max-age=300');
    reply.header('ETag', etag);
    if (request.headers['if-none-match'] === etag) return reply.code(304).send();

    return payload;
  });

  app.get<{ Params: { slug: string }; Querystring: { difficulty?: string } }>(
    '/api/decks/:slug',
    async (request, reply) => {
      const { slug } = request.params;
      const words = db.words(slug);

      if (words === null) {
        return reply.code(404).send({ error: `Unknown deck "${slug}"` });
      }

      const wanted = parseDifficulty(request.query.difficulty);
      const filtered = wanted ? words.filter((w) => wanted.has(w.difficulty)) : words;

      const meta =
        slug === EVERYTHING.slug
          ? EVERYTHING
          : db.decks().find((deck) => deck.slug === slug) ?? EVERYTHING;

      const payload = {
        slug,
        name: meta.name,
        emoji: meta.emoji,
        words: filtered,
      };

      const etag = etagFor(payload);
      reply.header('Cache-Control', 'public, max-age=300');
      reply.header('ETag', etag);
      if (request.headers['if-none-match'] === etag) return reply.code(304).send();

      return payload;
    },
  );
}
