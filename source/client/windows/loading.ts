import { loadingLeaves, loadingTones } from '#source/client/design-system/loading-leaves';
import { escapedHtml } from '#source/client/page/dom';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { MissingElementError } from '#source/errors/missing-element-error';

export enum LoadingDrawing {
  BRANCH = 'branch',
  PAPER = 'paper',
}

export enum LoadingState {
  FAILED = 'failed',
  LOADING = 'loading',
  READY = 'ready',
}

const LEAF = '<use href="#leaf-shape"/>';
const RETRY_HTML =
  '<svg aria-hidden="true" class="loading-retry" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/></svg>';

export function loadingHtml({ drawing, failure = '', text = '' }: Loading): string {
  const words = [
    text.length === 0 ? '' : `<span class="loading-text">${escapedHtml(text)}</span>`,
    failure.length === 0
      ? ''
      : `<span class="loading-failure">${escapedHtml(failure)}</span><button class="button loading-again" data-retry type="button">${loadingTexts.tryAgain}</button>`,
  ].join('');
  const role = words.length === 0 ? 'aria-hidden="true"' : 'role="status"';
  return `<div ${role} class="loading" data-drawing="${drawing}" data-loading="${LoadingState.LOADING}" data-part="loading">${drawingHtml(drawing)}${RETRY_HTML}${words}</div>`;
}

export function loadingOf(area: Element): HTMLElement {
  const loading = area.querySelector<HTMLElement>('[data-part="loading"]');
  if (loading == null) {
    throw new MissingElementError('loading');
  }
  return loading;
}

export function setLoadingState(element: HTMLElement, state: LoadingState): void {
  Object.assign(element.dataset, { loading: state });
}

export function waitingHtml(text: string): string {
  return `<div class="waiting">${loadingHtml({ drawing: LoadingDrawing.BRANCH, text })}</div>`;
}

function branchHtml(): string {
  const drawn = loadingLeaves.map(
    ({ place, shape }, index) =>
      `<g transform="${place}"><g class="branch-leaf" data-tone="${loadingTones[index % loadingTones.length] ?? ''}" data-turn="${String(index + 1)}"><g transform="${shape}">${LEAF}</g></g></g>`,
  );
  return `<svg aria-hidden="true" class="loading-drawing" viewBox="0 0 240 180"><path class="branch-stem" d="M14 132C70 122 120 58 214 52" pathLength="1"/>${drawn.join('')}</svg>`;
}

function drawingHtml(drawing: LoadingDrawing): string {
  switch (drawing) {
    case LoadingDrawing.BRANCH:
      return branchHtml();
    case LoadingDrawing.PAPER:
      return `<svg aria-hidden="true" class="loading-leaf" viewBox="0 -6 16 12">${LEAF}</svg>`;
  }
}

type Loading = { drawing: LoadingDrawing; failure?: string; text?: string };
