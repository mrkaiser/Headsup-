/**
 * Every sound is synthesised with WebAudio, so the app ships no audio assets
 * and works offline. The context must be created from a user gesture (the
 * "Start" tap) or mobile autoplay policy will leave it suspended.
 */

let context: AudioContext | null = null;
let enabled = true;

type Ctor = typeof AudioContext;

function audioContextCtor(): Ctor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

/** Call from a click/tap handler before the round begins. */
export function unlockAudio(): void {
  const Ctor = audioContextCtor();
  if (!Ctor) return;
  context ??= new Ctor();
  if (context.state === 'suspended') void context.resume();
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
}

function tone(
  frequency: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.18,
): void {
  if (!enabled || !context) return;

  const start = context.currentTime + startOffset;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);

  // Short attack/decay ramps keep the beeps from clicking.
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(envelope).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

/** Rising two-tone chirp. */
export const playCorrect = (): void => {
  tone(660, 0, 0.1, 'triangle');
  tone(990, 0.09, 0.16, 'triangle');
};

/** Low buzz. */
export const playPass = (): void => {
  tone(200, 0, 0.18, 'sawtooth', 0.12);
};

/** One click per second during the countdown. */
export const playCountdownTick = (): void => {
  tone(520, 0, 0.07, 'square', 0.1);
};

/** Urgent tick for the last ten seconds. */
export const playUrgentTick = (): void => {
  tone(880, 0, 0.05, 'square', 0.08);
};

/** Descending horn at the end of the round. */
export const playTimeUp = (): void => {
  tone(440, 0, 0.28, 'sawtooth', 0.16);
  tone(330, 0.26, 0.36, 'sawtooth', 0.16);
  tone(220, 0.58, 0.5, 'sawtooth', 0.16);
};

/** Rising fanfare when the round starts. */
export const playGo = (): void => {
  tone(523, 0, 0.12, 'triangle');
  tone(659, 0.1, 0.12, 'triangle');
  tone(784, 0.2, 0.24, 'triangle');
};
