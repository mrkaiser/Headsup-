import type { TiltAction } from './tilt.js';

export type Phase =
  | 'home'
  | 'deckSelect'
  | 'settings'
  | 'ready'
  | 'countdown'
  | 'playing'
  | 'results';

export interface RoundResult {
  text: string;
  got: boolean;
}

export interface GameState {
  phase: Phase;
  /** Where `home` should return to after settings/deck picking. */
  deckSlug: string | null;
  deckName: string;
  deckEmoji: string;
  cards: string[];
  index: number;
  results: RoundResult[];
  /** Configured round length, persisted across rounds. */
  roundMs: number;
  remainingMs: number;
  countdownMs: number;
  /** Last answer, for the full-screen flash. Cleared by CLEAR_FLASH. */
  flash: TiltAction | null;
}

export const COUNTDOWN_MS = 3200;

export const ROUND_LENGTHS_MS = [30_000, 60_000, 90_000, 120_000] as const;

export type Action =
  | { type: 'GO_HOME' }
  | { type: 'OPEN_DECKS' }
  | { type: 'OPEN_SETTINGS' }
  | { type: 'SET_ROUND_MS'; roundMs: number }
  | { type: 'SELECT_DECK'; slug: string; name: string; emoji: string }
  | { type: 'START_COUNTDOWN'; cards: string[] }
  | { type: 'TICK'; deltaMs: number }
  | { type: 'ANSWER'; answer: TiltAction }
  | { type: 'CLEAR_FLASH' }
  | { type: 'END_ROUND' };

export function initialState(roundMs = 60_000): GameState {
  return {
    phase: 'home',
    deckSlug: null,
    deckName: '',
    deckEmoji: '',
    cards: [],
    index: 0,
    results: [],
    roundMs,
    remainingMs: roundMs,
    countdownMs: COUNTDOWN_MS,
    flash: null,
  };
}

/** Banks the current card and advances; ends the round if the deck runs dry. */
function answer(state: GameState, got: boolean): GameState {
  const current = state.cards[state.index];
  if (current === undefined) return { ...state, phase: 'results' };

  const results = [...state.results, { text: current, got }];
  const index = state.index + 1;

  if (index >= state.cards.length) {
    return { ...state, results, index, phase: 'results', flash: got ? 'correct' : 'pass' };
  }
  return { ...state, results, index, flash: got ? 'correct' : 'pass' };
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'GO_HOME':
      return { ...initialState(state.roundMs), deckSlug: state.deckSlug, deckName: state.deckName, deckEmoji: state.deckEmoji };

    case 'OPEN_DECKS':
      return { ...state, phase: 'deckSelect' };

    case 'OPEN_SETTINGS':
      return { ...state, phase: 'settings' };

    case 'SET_ROUND_MS':
      return { ...state, roundMs: action.roundMs, remainingMs: action.roundMs };

    case 'SELECT_DECK':
      return {
        ...state,
        phase: 'ready',
        deckSlug: action.slug,
        deckName: action.name,
        deckEmoji: action.emoji,
      };

    case 'START_COUNTDOWN':
      return {
        ...state,
        phase: 'countdown',
        cards: action.cards,
        index: 0,
        results: [],
        remainingMs: state.roundMs,
        countdownMs: COUNTDOWN_MS,
        flash: null,
      };

    case 'TICK': {
      if (state.phase === 'countdown') {
        const countdownMs = state.countdownMs - action.deltaMs;
        if (countdownMs <= 0) return { ...state, phase: 'playing', countdownMs: 0 };
        return { ...state, countdownMs };
      }

      if (state.phase === 'playing') {
        const remainingMs = state.remainingMs - action.deltaMs;
        // The clock runs straight through correct guesses and passes; only
        // reaching zero ends the round.
        if (remainingMs <= 0) return { ...state, remainingMs: 0, phase: 'results' };
        return { ...state, remainingMs };
      }

      return state;
    }

    case 'ANSWER':
      if (state.phase !== 'playing') return state;
      return answer(state, action.answer === 'correct');

    case 'CLEAR_FLASH':
      return state.flash === null ? state : { ...state, flash: null };

    case 'END_ROUND':
      return state.phase === 'results' ? state : { ...state, phase: 'results' };

    default:
      return state;
  }
}

export const currentCard = (state: GameState): string | null =>
  state.cards[state.index] ?? null;

export const score = (state: GameState): number =>
  state.results.reduce((n, r) => n + (r.got ? 1 : 0), 0);
