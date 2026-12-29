import { isMotionReduced } from '#source/client/page/dom';

export const SMOOTH_EASING = 'cubic-bezier(.22,1,.36,1)';

export function clearAnimatedText(element: HTMLElement): void {
  replaceText(element, '');
}

export function writeAnimatedText(element: HTMLElement, text: string): void {
  if (element.dataset.text === text) {
    return;
  }
  replaceText(element, text);
  if (text.length > 0 && !isMotionReduced()) {
    element.animate(
      [
        { filter: 'blur(6px)', opacity: 0, transform: 'translateY(14px)' },
        { filter: 'blur(0)', opacity: 1, transform: 'none' },
      ],
      { duration: 620, easing: SMOOTH_EASING },
    );
  }
}

function replaceText(element: HTMLElement, text: string): void {
  const { dataset } = element;
  dataset.text = text;
  element.replaceChildren(text);
}
