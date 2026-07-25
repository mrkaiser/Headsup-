import { ROUND_LENGTHS_MS } from '../game/reducer.js';
import type { Settings } from '../storage.js';

interface Props {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
  onResetTeams: () => void;
  onBack: () => void;
}

const DIFFICULTY_LABELS: Record<number, string> = {
  1: 'Easy',
  2: 'Medium',
  3: 'Hard',
};

export function SettingsScreen({ settings, onChange, onResetTeams, onBack }: Props) {
  const toggleDifficulty = (level: number) => {
    const has = settings.difficulties.includes(level);
    const next = has
      ? settings.difficulties.filter((d) => d !== level)
      : [...settings.difficulties, level].sort();
    // Never let the player filter every card out.
    if (next.length === 0) return;
    onChange({ difficulties: next });
  };

  return (
    <div className="screen">
      <div className="topbar">
        <button className="back" onClick={onBack} aria-label="Back">
          ‹ Back
        </button>
        <h2>Settings</h2>
      </div>

      <div className="screen screen--scroll">
        <div className="stack">
          <div className="field">
            <span className="field__label">Round length</span>
            <div className="option-row">
              {ROUND_LENGTHS_MS.map((ms) => (
                <button
                  key={ms}
                  className={`chip${settings.roundMs === ms ? ' chip--on' : ''}`}
                  onClick={() => onChange({ roundMs: ms })}
                >
                  {ms / 1000}s
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field__label">Difficulty</span>
            <div className="option-row">
              {[1, 2, 3].map((level) => (
                <button
                  key={level}
                  className={`chip${settings.difficulties.includes(level) ? ' chip--on' : ''}`}
                  onClick={() => toggleDifficulty(level)}
                >
                  {DIFFICULTY_LABELS[level]}
                </button>
              ))}
            </div>
            <span className="field__hint">
              Turn off Hard for a mixed group, or leave Easy on its own for kids.
            </span>
          </div>

          <div className="field">
            <span className="field__label">Feedback</span>
            <div className="option-row">
              <button
                className={`chip${settings.sound ? ' chip--on' : ''}`}
                onClick={() => onChange({ sound: !settings.sound })}
              >
                Sound {settings.sound ? 'on' : 'off'}
              </button>
              <button
                className={`chip${settings.haptics ? ' chip--on' : ''}`}
                onClick={() => onChange({ haptics: !settings.haptics })}
              >
                Vibrate {settings.haptics ? 'on' : 'off'}
              </button>
            </div>
          </div>

          <div className="field">
            <span className="field__label">Teams</span>
            <span className="field__hint">
              After each round you can bank the score to Team A or Team B. Totals live on this
              device only.
            </span>
            <button className="btn btn--danger" onClick={onResetTeams}>
              Reset team scores
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
