import { SMOOTH_EASING } from '#source/client/motion/easing';

export function animateFromOrigin(
  element: HTMLElement | SVGElement,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Animation {
  const { origin } = element.dataset;
  if (origin != null) {
    const [x = '0', y = '0'] = origin.split(' ');
    element.style.setProperty('transform-origin', `${x}px ${y}px`);
  }
  return element.animate(keyframes, { easing: SMOOTH_EASING, fill: 'backwards', ...options });
}
