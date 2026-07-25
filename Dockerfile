# ---------- build ----------
FROM node:22-slim AS builder

# better-sqlite3 falls back to compiling from source when no prebuilt binary
# matches the platform.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.server.json vite.config.ts index.html ./
COPY public ./public
COPY data ./data
COPY scripts ./scripts
COPY server ./server
COPY src ./src

# Bake the word database into the image: it is read-only at runtime, so no Fly
# volume is needed and the app scales to as many machines as you like.
RUN npm run seed
RUN npm run build

# Drop dev dependencies so only runtime code is copied forward.
RUN npm prune --omit=dev

# ---------- runtime ----------
FROM node:22-slim AS runtime

ENV NODE_ENV=production \
    PORT=8080

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/db ./db

# node:22-slim ships an unprivileged `node` user; use it.
USER node

EXPOSE 8080

CMD ["node", "dist/server/index.js"]
