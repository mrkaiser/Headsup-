import { describe, expect, it } from 'vitest';
import {
  TILT,
  createTiltState,
  isUpright,
  pitchFromOrientation,
  stepTilt,
} from '../src/game/tilt.js';

describe('pitchFromOrientation', () => {
  it('reads ~0 when the screen is vertical, in portrait or either landscape', () => {
    // Portrait, upright, screen facing the group.
    expect(Math.abs(pitchFromOrientation(90, 0))).toBeLessThan(1);
    // Landscape both ways: gamma at +/-90 with the device still vertical.
    expect(Math.abs(pitchFromOrientation(0, 90))).toBeLessThan(1);
    expect(Math.abs(pitchFromOrientation(0, -90))).toBeLessThan(1);
  });

  it('reads +90 when the screen faces the floor (the "got it" flip)', () => {
    expect(pitchFromOrientation(180, 0)).toBeCloseTo(90, 5);
  });

  it('reads -90 when the screen faces the sky (the "pass" flip)', () => {
    expect(pitchFromOrientation(0, 0)).toBeCloseTo(-90, 5);
  });

  it('tracks the tilt away from vertical degree for degree', () => {
    // In portrait, beta = 90 is vertical, so pitch is simply beta - 90.
    expect(pitchFromOrientation(140, 0)).toBeCloseTo(50, 5);
    expect(pitchFromOrientation(60, 0)).toBeCloseTo(-30, 5);
  });

  it('is sign-consistent past the trigger threshold', () => {
    expect(pitchFromOrientation(150, 0)).toBeGreaterThan(TILT.triggerAngle);
    expect(pitchFromOrientation(30, 0)).toBeLessThan(-TILT.triggerAngle);
  });

  it('treats missing readings as neutral rather than throwing', () => {
    expect(pitchFromOrientation(null, null)).toBe(0);
    expect(pitchFromOrientation(NaN, 10)).toBe(0);
  });
});

describe('stepTilt hysteresis', () => {
  it('does not fire until the phone has been seen upright once', () => {
    let state = createTiltState();
    // Starts flipped down: must not burn a card.
    const first = stepTilt(state, 80, 1000);
    expect(first.action).toBeNull();

    state = first.state;
    state = stepTilt(state, 0, 1100).state; // arm
    expect(stepTilt(state, 80, 1200).action).toBe('correct');
  });

  it('fires exactly once per flip, no matter how many samples arrive', () => {
    let state = stepTilt(createTiltState(), 0, 0).state;
    const fired: string[] = [];

    // A real flip produces a stream of samples past the threshold.
    for (const [pitch, now] of [[60, 100], [75, 116], [88, 132], [80, 148]] as const) {
      const step = stepTilt(state, pitch, now);
      state = step.state;
      if (step.action) fired.push(step.action);
    }

    expect(fired).toEqual(['correct']);
  });

  it('re-arms only after passing back through the neutral band', () => {
    let state = stepTilt(createTiltState(), 0, 0).state;
    state = stepTilt(state, 80, 100).state; // fires, disarms

    // Still tilted, well past the cooldown — must stay silent.
    expect(stepTilt(state, 80, 5000).action).toBeNull();
    // Half way back is not enough.
    state = stepTilt(state, 40, 5100).state;
    expect(stepTilt(state, 80, 5200).action).toBeNull();

    // Back through neutral re-arms it.
    state = stepTilt(state, 5, 5300).state;
    expect(stepTilt(state, 80, 5400).action).toBe('correct');
  });

  it('distinguishes a downward flip from an upward one', () => {
    let state = stepTilt(createTiltState(), 0, 0).state;
    expect(stepTilt(state, -70, 100).action).toBe('pass');

    state = stepTilt(state, -70, 100).state;
    state = stepTilt(state, 0, 600).state;
    expect(stepTilt(state, 70, 700).action).toBe('correct');
  });

  it('honours the cooldown even if neutral is crossed instantly', () => {
    let state = stepTilt(createTiltState(), 0, 0).state;
    state = stepTilt(state, 80, 1000).state; // fire at t=1000
    state = stepTilt(state, 0, 1010).state; // re-armed almost immediately

    expect(stepTilt(state, 80, 1020).action).toBeNull(); // inside cooldown
    expect(stepTilt(state, 80, 1000 + TILT.cooldownMs + 1).action).toBe('correct');
  });
});

describe('isUpright', () => {
  it('accepts the neutral band and rejects tilts', () => {
    expect(isUpright(0)).toBe(true);
    expect(isUpright(TILT.neutralAngle - 1)).toBe(true);
    expect(isUpright(TILT.neutralAngle + 1)).toBe(false);
    expect(isUpright(-90)).toBe(false);
  });
});
