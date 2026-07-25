import { describe, expect, it } from 'vitest';
import {
  COUNTDOWN_MS,
  type GameState,
  currentCard,
  initialState,
  reducer,
  score,
} from '../src/game/reducer.js';

function playing(cards = ['Alpha', 'Bravo', 'Charlie'], roundMs = 60_000): GameState {
  let state = initialState(roundMs);
  state = reducer(state, { type: 'SELECT_DECK', slug: 'animals', name: 'Animals', emoji: '🐘' });
  state = reducer(state, { type: 'START_COUNTDOWN', cards });
  state = reducer(state, { type: 'TICK', deltaMs: COUNTDOWN_MS });
  return state;
}

describe('phase transitions', () => {
  it('walks home -> deck -> ready -> countdown -> playing', () => {
    let state = initialState();
    expect(state.phase).toBe('home');

    state = reducer(state, { type: 'OPEN_DECKS' });
    expect(state.phase).toBe('deckSelect');

    state = reducer(state, { type: 'SELECT_DECK', slug: 'tv', name: 'TV Shows', emoji: '📺' });
    expect(state.phase).toBe('ready');
    expect(state.deckName).toBe('TV Shows');

    state = reducer(state, { type: 'START_COUNTDOWN', cards: ['Friends'] });
    expect(state.phase).toBe('countdown');

    state = reducer(state, { type: 'TICK', deltaMs: COUNTDOWN_MS });
    expect(state.phase).toBe('playing');
  });

  it('keeps the chosen round length across a trip home', () => {
    let state = reducer(initialState(), { type: 'SET_ROUND_MS', roundMs: 90_000 });
    state = reducer(state, { type: 'GO_HOME' });
    expect(state.roundMs).toBe(90_000);
    expect(state.remainingMs).toBe(90_000);
  });
});

describe('answering', () => {
  it('banks a correct guess and advances to the next card', () => {
    let state = playing();
    expect(currentCard(state)).toBe('Alpha');

    state = reducer(state, { type: 'ANSWER', answer: 'correct' });
    expect(currentCard(state)).toBe('Bravo');
    expect(score(state)).toBe(1);
    expect(state.flash).toBe('correct');
  });

  it('records a pass without scoring it', () => {
    let state = playing();
    state = reducer(state, { type: 'ANSWER', answer: 'pass' });

    expect(score(state)).toBe(0);
    expect(state.results).toEqual([{ text: 'Alpha', got: false }]);
    expect(currentCard(state)).toBe('Bravo');
  });

  it('does not let the clock stop just because a card was answered', () => {
    let state = playing();
    const before = state.remainingMs;
    state = reducer(state, { type: 'ANSWER', answer: 'correct' });
    expect(state.remainingMs).toBe(before);

    state = reducer(state, { type: 'TICK', deltaMs: 1_000 });
    expect(state.remainingMs).toBe(before - 1_000);
    expect(state.phase).toBe('playing');
  });

  it('ignores answers outside of play', () => {
    const state = initialState();
    expect(reducer(state, { type: 'ANSWER', answer: 'correct' })).toBe(state);
  });

  it('ends the round when the deck runs dry', () => {
    let state = playing(['Only']);
    state = reducer(state, { type: 'ANSWER', answer: 'correct' });
    expect(state.phase).toBe('results');
    expect(score(state)).toBe(1);
  });
});

describe('the clock', () => {
  it('ends the round at zero and clamps', () => {
    let state = playing(['Alpha'], 5_000);
    state = reducer(state, { type: 'TICK', deltaMs: 4_999 });
    expect(state.phase).toBe('playing');

    state = reducer(state, { type: 'TICK', deltaMs: 2 });
    expect(state.phase).toBe('results');
    expect(state.remainingMs).toBe(0);
  });

  it('does not run while on the home screen', () => {
    const state = initialState();
    expect(reducer(state, { type: 'TICK', deltaMs: 5_000 })).toBe(state);
  });

  it('counts the countdown down before play starts', () => {
    let state = initialState();
    state = reducer(state, { type: 'SELECT_DECK', slug: 'a', name: 'A', emoji: '🅰️' });
    state = reducer(state, { type: 'START_COUNTDOWN', cards: ['Alpha'] });

    state = reducer(state, { type: 'TICK', deltaMs: 1_000 });
    expect(state.phase).toBe('countdown');
    expect(state.countdownMs).toBe(COUNTDOWN_MS - 1_000);
    expect(state.remainingMs).toBe(state.roundMs); // round clock untouched
  });
});

describe('flash', () => {
  it('clears on demand and is a no-op when already clear', () => {
    let state = playing();
    state = reducer(state, { type: 'ANSWER', answer: 'pass' });
    expect(state.flash).toBe('pass');

    state = reducer(state, { type: 'CLEAR_FLASH' });
    expect(state.flash).toBeNull();
    expect(reducer(state, { type: 'CLEAR_FLASH' })).toBe(state);
  });
});
