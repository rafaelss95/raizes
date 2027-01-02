import { vi } from 'vitest';

export class ScreenAnimation {
  currentTime = 0;
  onfinish: (() => void) | null = null;
  playState = 'running';
  readonly cancel = vi.fn<() => void>(() => {
    this.playState = 'idle';
  });
  readonly commitStyles = vi.fn<() => void>();
  readonly element: Element;
  readonly keyframes: unknown;
  readonly timing: KeyframeAnimationOptions;

  constructor(element: Element, keyframes: unknown, timing: KeyframeAnimationOptions) {
    this.element = element;
    this.keyframes = keyframes;
    this.timing = timing;
  }

  finish(): void {
    this.playState = 'finished';
    this.onfinish?.();
  }
}

export function animateScreen({
  isHeld = false,
}: AnimatedScreen = {}): ReadonlyArray<ScreenAnimation> {
  const animations: ScreenAnimation[] = [];
  function animate(
    this: Element,
    keyframes: unknown,
    timing: KeyframeAnimationOptions,
  ): ScreenAnimation {
    const animation = new ScreenAnimation(this, keyframes, timing);
    animations.push(animation);
    if (!isHeld) {
      queueMicrotask(() => animation.finish());
    }
    return animation;
  }
  Object.assign(Element.prototype, { animate });
  return animations;
}

type AnimatedScreen = { isHeld?: boolean };
