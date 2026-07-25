/**
 * Turning `deviceorientation` readings into CORRECT / PASS gestures.
 *
 * Everything here is pure so it can be unit tested without a device.
 */

export const TILT = {
  /** Past this many degrees from vertical, the gesture fires. */
  triggerAngle: 55,
  /** The phone must come back inside this band before it can fire again. */
  neutralAngle: 25,
  /** Floor on the gap between two fires, as a second line of defence. */
  cooldownMs: 350,
} as const;

export type TiltAction = 'correct' | 'pass';

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/**
 * Angle of the screen away from vertical, in degrees.
 *
 *   ~0   phone held upright at the forehead, screen facing the group
 *   +90  screen facing the floor  (the "got it" flip)
 *   -90  screen facing the sky    (the "pass" flip)
 *
 * Derived from the component of gravity along the screen normal, which is
 * `-cos(beta) * cos(gamma)`. Measuring against the screen normal rather than a
 * single axis means the result is identical in portrait and in either landscape
 * direction — no `screen.orientation.angle` juggling required.
 */
export function pitchFromOrientation(beta: number | null, gamma: number | null): number {
  if (beta === null || gamma === null || Number.isNaN(beta) || Number.isNaN(gamma)) {
    return 0;
  }
  const gravityAlongScreenNormal = -Math.cos(beta * RAD) * Math.cos(gamma * RAD);
  return Math.asin(clamp(gravityAlongScreenNormal, -1, 1)) * DEG;
}

export interface TiltState {
  /**
   * Whether a gesture may fire. Starts false: the phone has to be seen at rest
   * near vertical once before the first card can be answered, so a player who
   * starts the round holding the phone flat does not burn a card instantly.
   */
  armed: boolean;
  lastFiredAt: number;
}

export function createTiltState(): TiltState {
  return { armed: false, lastFiredAt: Number.NEGATIVE_INFINITY };
}

export interface TiltStep {
  state: TiltState;
  action: TiltAction | null;
}

/**
 * Feeds one orientation sample through the hysteresis state machine.
 *
 * A single flip produces exactly one action: firing disarms the machine, and
 * only a return through the neutral band re-arms it. That is what makes the
 * real-world "flip down to bank the word, flip back up for the next one"
 * motion map onto one card each time.
 */
export function stepTilt(state: TiltState, pitch: number, now: number): TiltStep {
  if (!state.armed) {
    if (Math.abs(pitch) < TILT.neutralAngle) {
      return { state: { ...state, armed: true }, action: null };
    }
    return { state, action: null };
  }

  if (now - state.lastFiredAt < TILT.cooldownMs) {
    return { state, action: null };
  }

  if (pitch >= TILT.triggerAngle) {
    return { state: { armed: false, lastFiredAt: now }, action: 'correct' };
  }
  if (pitch <= -TILT.triggerAngle) {
    return { state: { armed: false, lastFiredAt: now }, action: 'pass' };
  }

  return { state, action: null };
}

/** True once the phone is held close enough to vertical to begin a round. */
export function isUpright(pitch: number): boolean {
  return Math.abs(pitch) < TILT.neutralAngle;
}
