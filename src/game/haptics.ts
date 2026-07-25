let enabled = true;

export function setHapticsEnabled(value: boolean): void {
  enabled = value;
}

function vibrate(pattern: number | number[]): void {
  if (!enabled || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* some browsers expose the method but refuse to use it */
  }
}

export const buzzCorrect = () => vibrate(40);
export const buzzPass = () => vibrate([25, 60, 25]);
export const buzzTimeUp = () => vibrate([120, 80, 120, 80, 220]);
