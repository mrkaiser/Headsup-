import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type TiltAction,
  createTiltState,
  pitchFromOrientation,
  stepTilt,
} from './tilt.js';

export type MotionPermission = 'unsupported' | 'prompt' | 'granted' | 'denied';

interface DeviceOrientationEventStatic {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function motionApi(): DeviceOrientationEventStatic | null {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return null;
  return window.DeviceOrientationEvent as unknown as DeviceOrientationEventStatic;
}

function initialPermission(): MotionPermission {
  const api = motionApi();
  if (!api) return 'unsupported';
  // iOS 13+ gates the sensor behind an explicit, gesture-initiated prompt.
  return typeof api.requestPermission === 'function' ? 'prompt' : 'granted';
}

export interface TiltSensor {
  permission: MotionPermission;
  /** Ask iOS for sensor access. Must be called from a user gesture. */
  request: () => Promise<MotionPermission>;
  /** Latest pitch in degrees; 0 when no sensor is available. */
  pitch: number;
  /** True once at least one orientation event has arrived. */
  live: boolean;
}

/**
 * Subscribes to `deviceorientation` and reports gestures.
 *
 * `onAction` fires at most once per physical flip — see `stepTilt`. When the
 * sensor is unavailable or refused, this hook simply never fires and the play
 * screen's tap zones carry the game instead.
 */
export function useTilt(active: boolean, onAction: (action: TiltAction) => void): TiltSensor {
  const [permission, setPermission] = useState<MotionPermission>(initialPermission);
  const [pitch, setPitch] = useState(0);
  const [live, setLive] = useState(false);

  const handler = useRef(onAction);
  handler.current = onAction;

  const machine = useRef(createTiltState());

  // Each round starts from a clean slate: the phone must be seen upright once
  // before it can bank a card.
  useEffect(() => {
    if (active) machine.current = createTiltState();
  }, [active]);

  useEffect(() => {
    if (permission !== 'granted') return;

    const onOrientation = (event: DeviceOrientationEvent) => {
      // Desktop Chrome fires this event with null angles even though there is
      // no sensor behind it. Only a reading with real numbers counts as live,
      // otherwise the UI would tell a laptop user to tilt their screen.
      const hasReading = event.beta !== null && event.gamma !== null;
      if (!hasReading) return;

      const next = pitchFromOrientation(event.beta, event.gamma);
      setPitch(next);
      setLive(true);

      if (!active) return;
      const step = stepTilt(machine.current, next, performance.now());
      machine.current = step.state;
      if (step.action) handler.current(step.action);
    };

    window.addEventListener('deviceorientation', onOrientation);
    return () => window.removeEventListener('deviceorientation', onOrientation);
  }, [permission, active]);

  const request = useCallback(async (): Promise<MotionPermission> => {
    const api = motionApi();
    if (!api) {
      setPermission('unsupported');
      return 'unsupported';
    }
    if (typeof api.requestPermission !== 'function') {
      setPermission('granted');
      return 'granted';
    }
    try {
      const result = await api.requestPermission();
      const next: MotionPermission = result === 'granted' ? 'granted' : 'denied';
      setPermission(next);
      return next;
    } catch {
      setPermission('denied');
      return 'denied';
    }
  }, []);

  return { permission, request, pitch, live };
}
