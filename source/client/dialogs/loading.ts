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
const leaves = [
  { place: 'translate(41 124)', shape: 'rotate(-72) scale(1.92)' },
  { place: 'translate(56 116)', shape: 'rotate(19) scale(2)' },
  { place: 'translate(72 107)', shape: 'rotate(-76) scale(2.06)' },
  { place: 'translate(89 97)', shape: 'rotate(14) scale(2.09)' },
  { place: 'translate(106 87)', shape: 'rotate(-73) scale(2.1)' },
  { place: 'translate(124 77)', shape: 'rotate(17) scale(2.07)' },
  { place: 'translate(144 68)', shape: 'rotate(-64) scale(2.02)' },
  { place: 'translate(165 61)', shape: 'rotate(24) scale(1.95)' },
  { place: 'translate(188 55)', shape: 'rotate(-51) scale(1.85)' },
  { place: 'translate(214 52)', shape: 'rotate(-4) scale(1.75)' },
];
const RETRY_HTML =
  '<svg aria-hidden="true" class="loading-retry" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.500-5.800M20 3v4.500h-4.500"/></svg>';
const tones = ['', 'light', 'deep'];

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
  const drawn = leaves.map(
    ({ place, shape }, index) =>
      `<g transform="${place}"><g class="branch-leaf" data-tone="${tones[index % tones.length] ?? ''}" data-turn="${String(index + 1)}"><g transform="${shape}">${LEAF}</g></g></g>`,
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
