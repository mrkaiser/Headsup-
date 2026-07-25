import type { TeamScores } from '../storage.js';

interface Props {
  totalWords: number | null;
  teams: TeamScores;
  onPlay: () => void;
  onSettings: () => void;
}

export function HomeScreen({ totalWords, teams, onPlay, onSettings }: Props) {
  const hasTeamScores = teams.a > 0 || teams.b > 0;

  return (
    <div className="screen">
      <div className="center">
        <h1 className="title">
          HEADS
          <br />
          UP
        </h1>
        <p className="subtitle">
          Hold the phone to your forehead.
          <br />
          The group shouts hints — you guess.
          <br />
          <strong>Tilt down</strong> when you get it, <strong>tilt up</strong> to pass.
        </p>
      </div>

      {hasTeamScores && (
        <div className="teams">
          <div className="team">
            <span className="team__score">{teams.a}</span>
            <span className="team__name">Team A</span>
          </div>
          <div className="team">
            <span className="team__score">{teams.b}</span>
            <span className="team__name">Team B</span>
          </div>
        </div>
      )}

      <div className="stack">
        <button className="btn btn--primary" onClick={onPlay}>
          Play
        </button>
        <button className="btn btn--ghost" onClick={onSettings}>
          Settings
        </button>
        {totalWords !== null && (
          <p className="subtitle" style={{ textAlign: 'center', fontSize: 13 }}>
            {totalWords.toLocaleString()} cards ready to go
          </p>
        )}
      </div>
    </div>
  );
}
