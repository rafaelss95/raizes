import { elementOf } from '#source/client/page/dom';
import { canvasOf } from '#source/client/scenes/camera/canvas-frame';

export function openingElements(): OpeningElements {
  const opening = elementOf('opening', HTMLElement);
  return {
    canvas: canvasOf(opening),
    caption: elementOf('opening-caption', HTMLElement),
    end: elementOf('opening-end', HTMLElement),
    enter: elementOf('opening-enter', HTMLElement),
    enterHint: elementOf('opening-enter-hint', HTMLElement),
    enterTitle: elementOf('opening-enter-title', HTMLElement),
    extra: elementOf('opening-extra', HTMLElement),
    glow: elementOf('opening-glow', HTMLElement),
    mark: elementOf('opening-mark', HTMLElement),
    number: elementOf('opening-number', HTMLElement),
    opening,
    sentence: elementOf('opening-sentence', HTMLElement),
  };
}

export type OpeningElements = {
  canvas: HTMLCanvasElement;
  caption: HTMLElement;
  end: HTMLElement;
  enter: HTMLElement;
  enterHint: HTMLElement;
  enterTitle: HTMLElement;
  extra: HTMLElement;
  glow: HTMLElement;
  mark: HTMLElement;
  number: HTMLElement;
  opening: HTMLElement;
  sentence: HTMLElement;
};
