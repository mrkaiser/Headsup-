/**
 * All persistence is client-side. Nothing a player does is sent to the server,
 * which is why the deck API can stay read-only and cacheable.
 */

const KEY = 'headsup.v1';

/** Cards seen in the last few rounds of a deck, kept out of the next shuffle. */
const RECENT_LIMIT = 400;

export interface Settings {
  roundMs: number;
  difficulties: number[];
  sound: boolean;
  haptics: boolean;
}

export interface TeamScores {
  a: number;
  b: number;
}

interface Store {
  settings: Settings;
  /** deck slug -> recently served card text */
  recent: Record<string, string[]>;
  /** deck slug -> best score */
  best: Record<string, number>;
  teams: TeamScores;
}

const DEFAULTS: Store = {
  settings: { roundMs: 60_000, difficulties: [1, 2, 3], sound: true, haptics: true },
  recent: {},
  best: {},
  teams: { a: 0, b: 0 },
};

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const parsed = JSON.parse(raw) as Partial<Store>;
    return {
      settings: { ...DEFAULTS.settings, ...parsed.settings },
      recent: parsed.recent ?? {},
      best: parsed.best ?? {},
      teams: { ...DEFAULTS.teams, ...parsed.teams },
    };
  } catch {
    // Private browsing, quota errors, corrupted JSON — play on with defaults.
    return structuredClone(DEFAULTS);
  }
}

function write(store: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* nothing we can do, and nothing worth interrupting the game for */
  }
}

export function loadSettings(): Settings {
  return read().settings;
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const store = read();
  store.settings = { ...store.settings, ...patch };
  write(store);
  return store.settings;
}

export function recentFor(slug: string): Set<string> {
  return new Set(read().recent[slug] ?? []);
}

export function rememberServed(slug: string, texts: string[]): void {
  if (texts.length === 0) return;
  const store = read();
  const previous = store.recent[slug] ?? [];
  // Newest first, de-duplicated, capped.
  const merged = [...texts, ...previous.filter((t) => !texts.includes(t))];
  store.recent[slug] = merged.slice(0, RECENT_LIMIT);
  write(store);
}

export function bestFor(slug: string): number {
  return read().best[slug] ?? 0;
}

/** Returns true when this round set a new record for the deck. */
export function recordScore(slug: string, value: number): boolean {
  const store = read();
  const previous = store.best[slug] ?? 0;
  if (value <= previous) return false;
  store.best[slug] = value;
  write(store);
  return true;
}

export function loadTeams(): TeamScores {
  return read().teams;
}

export function addToTeam(team: 'a' | 'b', points: number): TeamScores {
  const store = read();
  store.teams = { ...store.teams, [team]: store.teams[team] + points };
  write(store);
  return store.teams;
}

export function resetTeams(): TeamScores {
  const store = read();
  store.teams = { a: 0, b: 0 };
  write(store);
  return store.teams;
}
