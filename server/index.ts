import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { openDatabase } from './db.js';
import { registerDeckRoutes } from './routes/decks.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? '0.0.0.0';

/** Built client assets: dist/client relative to the repo root. */
function findClientDir(): string | null {
  const candidates = [resolve(HERE, '../client'), resolve(HERE, '../../dist/client')];
  return candidates.find((dir) => existsSync(resolve(dir, 'index.html'))) ?? null;
}

async function main() {
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? 'info' },
    trustProxy: true,
  });

  const db = openDatabase();
  registerDeckRoutes(app, db);

  const clientDir = findClientDir();
  if (clientDir) {
    await app.register(fastifyStatic, {
      root: clientDir,
      // Caching is decided by URL in the onSend hook below; without this
      // @fastify/static stamps its own `max-age=0` on every response.
      cacheControl: false,
    });

    // Vite emits content-hashed filenames under /assets, so those are safe to
    // cache forever. Everything else — index.html, sw.js, the manifest — must
    // revalidate so a deploy is picked up immediately.
    app.addHook('onSend', async (request, reply) => {
      if (request.url.startsWith('/api/')) return; // the API sets its own
      reply.header(
        'Cache-Control',
        request.url.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
      );
    });

    // SPA fallback: anything that is not an API call renders the app shell.
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.code(404).send({ error: 'Not found' });
      }
      return reply.sendFile('index.html');
    });
  } else {
    app.log.warn('No built client found — serving the API only (run `npm run build:client`).');
  }

  const shutdown = async () => {
    await app.close();
    db.close();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  await app.listen({ port: PORT, host: HOST });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
