import type { DeckSummary } from '../api.js';
import { bestFor } from '../storage.js';

interface Props {
  decks: DeckSummary[];
  loading: boolean;
  error: string | null;
  onBack: () => void;
  onPick: (deck: DeckSummary) => void;
  onRetry: () => void;
}

export function DeckSelectScreen({ decks, loading, error, onBack, onPick, onRetry }: Props) {
  return (
    <div className="screen">
      <div className="topbar">
        <button className="back" onClick={onBack} aria-label="Back">
          ‹ Back
        </button>
        <h2>Pick a deck</h2>
      </div>

      {loading && <p className="subtitle">Loading decks…</p>}

      {error && (
        <div className="stack">
          <p className="subtitle">Could not load the decks: {error}</p>
          <button className="btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      )}

      <div className="screen screen--scroll">
        <div className="deck-grid">
          {decks.map((deck) => {
            const best = bestFor(deck.slug);
            return (
              <button
                key={deck.slug}
                className={
                  deck.slug === 'everything' ? 'deck-card deck-card--everything' : 'deck-card'
                }
                onClick={() => onPick(deck)}
              >
                <span className="deck-card__emoji">{deck.emoji}</span>
                <span className="deck-card__name">{deck.name}</span>
                <span className="deck-card__meta">
                  {deck.wordCount} cards{best > 0 ? ` · best ${best}` : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
