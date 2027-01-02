import { animate } from 'motion/mini';
import { smoothEasing } from '#source/client/design-system/easing';

const CAPITAL_PATTERN = /[A-Z]/gu;
const MILLISECONDS_IN_SECOND = 1000;

export enum MotionEnd {
  CLEARED = 'cleared',
  KEPT = 'kept',
}

export function playMotion(
  element: HTMLElement | SVGElement,
  keyframes: Keyframes,
  timing: MotionTiming,
): void {
  const { curve = smoothEasing, delay = 0, duration, opacityTimes, repeat = 0 } = timing;
  const shared = {
    delay: delay / MILLISECONDS_IN_SECOND,
    duration: duration / MILLISECONDS_IN_SECOND,
    ease: curve,
    onComplete: (): void => leaveMotion(element, keyframes, timing.end ?? MotionEnd.CLEARED),
    repeat,
  };
  animate(
    [element],
    { ...keyframes },
    opacityTimes == null ? shared : { ...shared, opacity: { ...shared, times: opacityTimes } },
  );
}

function leaveMotion(
  element: HTMLElement | SVGElement,
  keyframes: Keyframes,
  end: MotionEnd,
): void {
  switch (end) {
    case MotionEnd.CLEARED:
      for (const name of Object.keys(keyframes)) {
        element.style.removeProperty(styleName(name));
      }
      break;
    case MotionEnd.KEPT:
      break;
  }
}

function styleName(name: string): string {
  return name.replaceAll(CAPITAL_PATTERN, (letter) => `-${letter.toLowerCase()}`);
}

type Curve = readonly [number, number, number, number];

type Keyframes = Readonly<Record<string, (number | string)[]>>;

type MotionTiming = {
  curve?: Curve;
  delay?: number;
  duration: number;
  end?: MotionEnd;
  opacityTimes?: number[];
  repeat?: number;
};
