const BACK_CUBIC = 2.4;
const BACK_SQUARE = 1.4;
const CUBE = 3;
const DOUBLE = 2;
export const SMOOTH_EASING = 'cubic-bezier(.22,1,.36,1)';
export const springCurve = [0.34, 1.5, 0.64, 1] as const;
export const SPRING_EASING = 'cubic-bezier(.34,1.5,.64,1)';

export function clamp(value: number, minimum = 0, maximum = 1): number {
  return Math.max(minimum, Math.min(maximum, value));
}

export function easeOut(progress: number): number {
  return 1 - (1 - clamp(progress)) ** CUBE;
}

export function easeOutBack(progress: number): number {
  const remaining = clamp(progress) - 1;
  return 1 + BACK_CUBIC * remaining ** CUBE + BACK_SQUARE * remaining * remaining;
}

export function smoothStep(progress: number): number {
  const bounded = clamp(progress);
  return bounded * bounded * (CUBE - DOUBLE * bounded);
}
