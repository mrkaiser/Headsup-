import type { RoundResult } from '../game/reducer.js';
import type { TeamScores } from '../storage.js';

interface Props {
  results: RoundResult[];
  score: number;
  deckName: string;
  isPersonalBest: boolean;
  teams: TeamScores;
  onBankToTeam: (team: 'a' | 'b') => void;
  onPlayAgain: () => void;
  onChangeDeck: () => void;
  onHome: () => void;
}

export function ResultsScreen({
  results,
  score,
  deckName,
  isPersonalBest,
  teams,
  onBankToTeam,
  onPlayAgain,
  onChangeDeck,
  onHome,
}: Props) {
  return (
    <div className="screen">
      <div className="topbar">
        <button className="back" onClick={onHome} aria-label="Home">
          ‹ Home
        </button>
        <h2>Time's up</h2>
      </div>

      <div className="score-hero">
        <span className="score-hero__value" data-testid="final-score">
          {score}
        </span>
        <span className="score-hero__label">
          out of {results.length} card{results.length === 1 ? '' : 's'} · {deckName}
        </span>
        {isPersonalBest && <span className="badge">New best!</span>}
      </div>

      <div className="teams">
        <button className="team" onClick={() => onBankToTeam('a')}>
          <span className="team__score">{teams.a}</span>
          <span className="team__name">+{score} to Team A</span>
        </button>
        <button className="team" onClick={() => onBankToTeam('b')}>
          <span className="team__score">{teams.b}</span>
          <span className="team__name">+{score} to Team B</span>
        </button>
      </div>

      <div className="screen screen--scroll">
        <div className="result-list">
          {results.length === 0 && <p className="subtitle">No cards this round — go again!</p>}
          {results.map((result, index) => (
            <div
              key={`${result.text}-${index}`}
              className={`result-row ${result.got ? 'result-row--got' : 'result-row--missed'}`}
            >
              <span className="result-row__mark">{result.got ? '✅' : '⏭️'}</span>
              <span>{result.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="stack">
        <button className="btn btn--primary" onClick={onPlayAgain}>
          Play again
        </button>
        <button className="btn btn--ghost" onClick={onChangeDeck}>
          Change deck
        </button>
      </div>
    </div>
  );
}
