import type { TiltAction } from '../game/tilt.js';

interface Props {
  word: string | null;
  remainingMs: number;
  score: number;
  flash: TiltAction | null;
  tiltMode: boolean;
  onAnswer: (answer: TiltAction) => void;
}

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}` : String(seconds);
}

export function PlayScreen({ word, remainingMs, score, flash, tiltMode, onAnswer }: Props) {
  const urgent = remainingMs <= 10_000;

  if (flash) {
    return (
      <div className={`play play--${flash}`} data-testid="flash">
        <span className="play__flashword">{flash === 'correct' ? 'GOT IT!' : 'PASS'}</span>
      </div>
    );
  }

  return (
    <div className="play" data-testid="play">
      <span className={`play__clock${urgent ? ' play__clock--urgent' : ''}`} data-testid="clock">
        {formatClock(remainingMs)}
      </span>

      {/*
        Tap zones are always live, even when tilt is working — a player whose
        sensor drops out mid-round should not be stranded.
      */}
      <button
        className="tapzone tapzone--pass"
        aria-label="Pass"
        data-testid="tap-pass"
        onClick={() => onAnswer('pass')}
      />
      <button
        className="tapzone tapzone--correct"
        aria-label="Got it"
        data-testid="tap-correct"
        onClick={() => onAnswer('correct')}
      />

      <span className="play__word" data-testid="word">
        {word}
      </span>

      <span className="play__hint">
        {tiltMode ? 'Tilt down = got it · Tilt up = pass' : 'Tap right = got it · Tap left = pass'}
      </span>
      <span className="play__score" data-testid="score">
        {score} correct
      </span>
    </div>
  );
}
