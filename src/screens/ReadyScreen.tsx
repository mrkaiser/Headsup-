import { TILT } from '../game/tilt.js';
import type { MotionPermission } from '../game/useTilt.js';

interface Props {
  deckName: string;
  deckEmoji: string;
  roundMs: number;
  loading: boolean;
  error: string | null;
  permission: MotionPermission;
  pitch: number;
  sensorLive: boolean;
  onEnableMotion: () => void;
  onStart: () => void;
  onBack: () => void;
}

export function ReadyScreen({
  deckName,
  deckEmoji,
  roundMs,
  loading,
  error,
  permission,
  pitch,
  sensorLive,
  onEnableMotion,
  onStart,
  onBack,
}: Props) {
  const tiltMode = permission === 'granted' && sensorLive;
  // How close to vertical the phone is right now, 0..1.
  const uprightness = Math.max(0, 1 - Math.abs(pitch) / 90);

  return (
    <div className="screen">
      <div className="topbar">
        <button className="back" onClick={onBack} aria-label="Back">
          ‹ Back
        </button>
        <h2>
          {deckEmoji} {deckName}
        </h2>
      </div>

      <div className="center">
        <p className="subtitle">
          {roundMs / 1000} seconds. Hold the phone flat against your forehead so the group can
          read the screen.
        </p>

        {tiltMode ? (
          <>
            <p className="subtitle">
              <strong>Tilt down</strong> when you guess right.
              <br />
              <strong>Tilt up</strong> to pass.
            </p>
            <div className="tilt-meter" aria-hidden="true">
              <div className="tilt-meter__fill" style={{ width: `${uprightness * 100}%` }} />
            </div>
            <p className="subtitle" style={{ fontSize: 13 }}>
              {Math.abs(pitch) < TILT.neutralAngle
                ? 'Nice — hold it there.'
                : 'Straighten the phone up to begin.'}
            </p>
          </>
        ) : (
          <p className="subtitle">
            <strong>Tap the right half</strong> of the screen when you guess right.
            <br />
            <strong>Tap the left half</strong> to pass.
          </p>
        )}

        {permission === 'prompt' && (
          <button className="btn" onClick={onEnableMotion}>
            Enable tilt controls
          </button>
        )}

        {permission === 'denied' && (
          <p className="subtitle" style={{ fontSize: 13 }}>
            Motion access was denied, so tapping is on instead. You can re-enable it in your
            browser's site settings.
          </p>
        )}

        {permission === 'unsupported' && (
          <p className="subtitle" style={{ fontSize: 13 }}>
            This device has no tilt sensor — tap controls are on.
          </p>
        )}

        {error && <p className="subtitle">Could not load the deck: {error}</p>}
      </div>

      <button className="btn btn--primary" onClick={onStart} disabled={loading || Boolean(error)}>
        {loading ? 'Shuffling…' : 'Start round'}
      </button>
    </div>
  );
}
