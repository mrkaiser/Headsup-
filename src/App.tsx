import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { type DeckSummary, fetchDeck, fetchDecks } from './api.js';
import {
  currentCard,
  initialState,
  reducer,
  score as scoreOf,
} from './game/reducer.js';
import type { TiltAction } from './game/tilt.js';
import { mulberry32, orderRound } from './game/shuffle.js';
import { useCountdown } from './game/useCountdown.js';
import { useTilt } from './game/useTilt.js';
import { useWakeLock } from './game/useWakeLock.js';
import * as audio from './game/audio.js';
import * as haptics from './game/haptics.js';
import * as storage from './storage.js';

import { CountdownScreen } from './screens/CountdownScreen.js';
import { DeckSelectScreen } from './screens/DeckSelectScreen.js';
import { HomeScreen } from './screens/HomeScreen.js';
import { PlayScreen } from './screens/PlayScreen.js';
import { ReadyScreen } from './screens/ReadyScreen.js';
import { ResultsScreen } from './screens/ResultsScreen.js';
import { SettingsScreen } from './screens/SettingsScreen.js';

const FLASH_MS = 480;

/** Ask for landscape where the browser allows it; iOS Safari simply refuses. */
function requestLandscape(): void {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (o: string) => Promise<void>;
  };
  void orientation?.lock?.('landscape').catch(() => {});
}

export function App() {
  const [settings, setSettings] = useState(storage.loadSettings);
  const [state, dispatch] = useReducer(reducer, settings.roundMs, initialState);

  const [decks, setDecks] = useState<DeckSummary[]>([]);
  const [decksLoading, setDecksLoading] = useState(false);
  const [decksError, setDecksError] = useState<string | null>(null);

  const [deckLoading, setDeckLoading] = useState(false);
  const [deckError, setDeckError] = useState<string | null>(null);
  const cardsRef = useRef<string[]>([]);

  const [teams, setTeams] = useState(storage.loadTeams);
  const [isPersonalBest, setIsPersonalBest] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  const playing = state.phase === 'playing';
  const roundActive = playing || state.phase === 'countdown';

  // ---- feedback settings flow through to the singleton helpers ----
  useEffect(() => {
    audio.setSoundEnabled(settings.sound);
    haptics.setHapticsEnabled(settings.haptics);
  }, [settings.sound, settings.haptics]);

  // ---- answering, from either tilt or tap ----
  const answer = useCallback((action: TiltAction) => {
    if (action === 'correct') {
      audio.playCorrect();
      haptics.buzzCorrect();
    } else {
      audio.playPass();
      haptics.buzzPass();
    }
    dispatch({ type: 'ANSWER', answer: action });
  }, []);

  const tilt = useTilt(playing, answer);
  const tiltMode = tilt.permission === 'granted' && tilt.live;

  useWakeLock(roundActive);

  // ---- the clock ----
  const lastTickSecond = useRef<number>(-1);
  useCountdown(roundActive, (deltaMs) => dispatch({ type: 'TICK', deltaMs }));

  // Audible ticks: once per second during the countdown, and for the final
  // ten seconds of the round.
  useEffect(() => {
    if (state.phase === 'countdown') {
      const second = Math.ceil(state.countdownMs / 1000);
      if (second !== lastTickSecond.current) {
        lastTickSecond.current = second;
        if (second > 0) audio.playCountdownTick();
      }
    } else if (state.phase === 'playing') {
      const second = Math.ceil(state.remainingMs / 1000);
      if (second !== lastTickSecond.current) {
        lastTickSecond.current = second;
        if (second <= 10 && second > 0) audio.playUrgentTick();
      }
    }
  }, [state.phase, state.countdownMs, state.remainingMs]);

  // ---- round start / end sounds ----
  const previousPhase = useRef(state.phase);
  useEffect(() => {
    const from = previousPhase.current;
    previousPhase.current = state.phase;
    if (from === state.phase) return;

    if (state.phase === 'playing') {
      audio.playGo();
    }

    if (state.phase === 'results') {
      audio.playTimeUp();
      haptics.buzzTimeUp();

      const slug = state.deckSlug;
      if (slug) {
        const served = state.results.map((r) => r.text);
        storage.rememberServed(slug, served);
        setIsPersonalBest(storage.recordScore(slug, scoreOf(state)));
      }
    }
  }, [state]);

  // ---- clear the correct/pass flash after a beat ----
  useEffect(() => {
    if (!state.flash) return;
    const timer = setTimeout(() => dispatch({ type: 'CLEAR_FLASH' }), FLASH_MS);
    return () => clearTimeout(timer);
  }, [state.flash]);

  // ---- nag about portrait only while a round is on screen ----
  useEffect(() => {
    const check = () => setIsPortrait(window.innerHeight > window.innerWidth);
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('playing-portrait', roundActive && isPortrait);
    return () => document.body.classList.remove('playing-portrait');
  }, [roundActive, isPortrait]);

  // ---- deck list ----
  const loadDecks = useCallback(async () => {
    setDecksLoading(true);
    setDecksError(null);
    try {
      setDecks(await fetchDecks());
    } catch (error) {
      setDecksError(error instanceof Error ? error.message : 'unknown error');
    } finally {
      setDecksLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDecks();
  }, [loadDecks]);

  const totalWords = useMemo(
    () => decks.find((deck) => deck.slug === 'everything')?.wordCount ?? null,
    [decks],
  );

  // ---- picking a deck pre-loads its cards so "Start" is instant ----
  const pickDeck = useCallback(
    async (deck: DeckSummary) => {
      dispatch({ type: 'SELECT_DECK', slug: deck.slug, name: deck.name, emoji: deck.emoji });
      setDeckLoading(true);
      setDeckError(null);
      cardsRef.current = [];

      try {
        const detail = await fetchDeck(deck.slug, settings.difficulties);
        const recent = storage.recentFor(deck.slug);
        const seed = (Math.random() * 2 ** 32) >>> 0;
        cardsRef.current = orderRound(
          detail.words.map((word) => word.text),
          (text) => recent.has(text),
          mulberry32(seed),
        );
      } catch (error) {
        setDeckError(error instanceof Error ? error.message : 'unknown error');
      } finally {
        setDeckLoading(false);
      }
    },
    [settings.difficulties],
  );

  const startRound = useCallback(() => {
    if (cardsRef.current.length === 0) return;
    // Both of these need a real user gesture behind them.
    audio.unlockAudio();
    requestLandscape();
    lastTickSecond.current = -1;
    setIsPersonalBest(false);
    dispatch({ type: 'START_COUNTDOWN', cards: cardsRef.current });
  }, []);

  const updateSettings = useCallback((patch: Partial<storage.Settings>) => {
    const next = storage.saveSettings(patch);
    setSettings(next);
    if (patch.roundMs !== undefined) {
      dispatch({ type: 'SET_ROUND_MS', roundMs: patch.roundMs });
    }
  }, []);

  const bankToTeam = useCallback(
    (team: 'a' | 'b') => setTeams(storage.addToTeam(team, scoreOf(state))),
    [state],
  );

  const replay = useCallback(() => {
    const deck = decks.find((d) => d.slug === state.deckSlug);
    if (deck) void pickDeck(deck);
  }, [decks, state.deckSlug, pickDeck]);

  // ---- render ----
  const rotateHint = (
    <div className="rotate-hint" data-testid="rotate-hint">
      <span className="rotate-hint__icon">📱</span>
      <p className="subtitle">Turn the phone sideways for the best view.</p>
    </div>
  );

  switch (state.phase) {
    case 'deckSelect':
      return (
        <div className="app">
          <DeckSelectScreen
            decks={decks}
            loading={decksLoading}
            error={decksError}
            onBack={() => dispatch({ type: 'GO_HOME' })}
            onPick={(deck) => void pickDeck(deck)}
            onRetry={() => void loadDecks()}
          />
        </div>
      );

    case 'settings':
      return (
        <div className="app">
          <SettingsScreen
            settings={settings}
            onChange={updateSettings}
            onResetTeams={() => setTeams(storage.resetTeams())}
            onBack={() => dispatch({ type: 'GO_HOME' })}
          />
        </div>
      );

    case 'ready':
      return (
        <div className="app">
          <ReadyScreen
            deckName={state.deckName}
            deckEmoji={state.deckEmoji}
            roundMs={state.roundMs}
            loading={deckLoading}
            error={deckError}
            permission={tilt.permission}
            pitch={tilt.pitch}
            sensorLive={tilt.live}
            onEnableMotion={() => void tilt.request()}
            onStart={startRound}
            onBack={() => dispatch({ type: 'OPEN_DECKS' })}
          />
        </div>
      );

    case 'countdown':
      return (
        <>
          <CountdownScreen countdownMs={state.countdownMs} />
          {rotateHint}
        </>
      );

    case 'playing':
      return (
        <>
          <PlayScreen
            word={currentCard(state)}
            remainingMs={state.remainingMs}
            score={scoreOf(state)}
            flash={state.flash}
            tiltMode={tiltMode}
            onAnswer={answer}
          />
          {rotateHint}
        </>
      );

    case 'results':
      return (
        <div className="app">
          <ResultsScreen
            results={state.results}
            score={scoreOf(state)}
            deckName={state.deckName}
            isPersonalBest={isPersonalBest}
            teams={teams}
            onBankToTeam={bankToTeam}
            onPlayAgain={replay}
            onChangeDeck={() => dispatch({ type: 'OPEN_DECKS' })}
            onHome={() => dispatch({ type: 'GO_HOME' })}
          />
        </div>
      );

    case 'home':
    default:
      return (
        <div className="app">
          <HomeScreen
            totalWords={totalWords}
            teams={teams}
            onPlay={() => dispatch({ type: 'OPEN_DECKS' })}
            onSettings={() => dispatch({ type: 'OPEN_SETTINGS' })}
          />
        </div>
      );
  }
}
