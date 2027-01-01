import type { PageTile } from '#source/client/scenes/book-preview/page-tile';
import type { SampledBook } from '#source/client/scenes/book/book-pages';
import { closestElement, ignoreFailure } from '#source/client/controls/elements';
import { coverSiblings } from '#source/client/dialogs/covered-siblings';
import {
  LoadingDrawing,
  loadingHtml,
  loadingOf,
  LoadingState,
  setLoadingState,
} from '#source/client/dialogs/loading';
import { clamp } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { samplePageNumber } from '#source/client/scenes/book-preview/samples';
import { canvasContext, drawingScale, newCanvas } from '#source/client/scenes/camera/canvas-frame';
import { bookTexts, samplePlaceText } from '#source/client/texts/book-texts';

const durations = { appear: 220, close: 320, open: 420 };
const FLY_EASING = 'cubic-bezier(.3,1,.4,1)';
const FAILED_TEXT: string = LoadingState.FAILED;
const SHARPNESS = 3;
const state: ViewerState = {
  bookOf: () => Promise.resolve(null),
  drawn: new Set(),
  isClosing: false,
  night: null,
  tiles: [],
};

export function closePageViewer(): void {
  if (!isViewerOpen()) {
    return;
  }
  viewerElement().hidden = true;
  state.isClosing = false;
  stripElement().replaceChildren();
  state.night?.cancel();
  coverSiblings(viewerElement(), false);
}

export function openPageViewer(
  { tile, tiles }: EnlargedTile,
  bookOf: () => Promise<SampledBook | null>,
): void {
  const strip = stripElement();
  Object.assign(state, { bookOf, drawn: new Set(), isClosing: false, tiles });
  strip.replaceChildren(...tiles.map((each) => slideOf(each)));
  viewerElement().hidden = false;
  coverSiblings(viewerElement(), true);
  strip.scrollLeft = tiles.indexOf(tile) * strip.clientWidth;
  describe();
  elementOf('page-viewer-close', HTMLElement).focus({ preventScroll: true });
  fly(tile, tiles.indexOf(tile), true).catch(ignoreFailure);
}

export function startPageViewer(): void {
  const strip = stripElement();
  strip.addEventListener('click', (event) => {
    if (closestElement(event, '[data-retry]') == null) {
      leave();
    } else {
      fill(shownPlace()).catch(ignoreFailure);
    }
  });
  strip.addEventListener('scroll', () => {
    if (isViewerOpen() && !state.isClosing) {
      describe();
    }
  });
  elementOf('page-viewer-close', HTMLElement).addEventListener('click', leave);
  elementOf('page-viewer-next', HTMLElement).addEventListener('click', () => {
    turn(1);
  });
  elementOf('page-viewer-previous', HTMLElement).addEventListener('click', () => {
    turn(-1);
  });
  document.addEventListener(
    'keydown',
    (event) => {
      const answers = new Map([
        [
          'ArrowLeft',
          (): void => {
            turn(-1);
          },
        ],
        [
          'ArrowRight',
          (): void => {
            turn(1);
          },
        ],
        ['Escape', leave],
      ]);
      const answer = isViewerOpen() ? answers.get(event.key) : null;
      if (answer != null) {
        event.preventDefault();
        event.stopPropagation();
        answer();
      }
    },
    { capture: true },
  );
}

function describe(): void {
  const place = shownPlace();
  const { tiles } = state;
  const last = tiles.length - 1;
  elementOf('page-viewer-title', HTMLElement).textContent = tiles[place]?.sample.title ?? '';
  elementOf('page-viewer-place', HTMLElement).textContent = samplePlaceText(
    place + 1,
    tiles.length,
  );
  elementOf('page-viewer-previous', HTMLButtonElement).disabled = place === 0;
  elementOf('page-viewer-next', HTMLButtonElement).disabled = place === last;
  for (const near of [place, place - 1, place + 1]) {
    fill(near).catch(ignoreFailure);
  }
}

async function fill(place: number): Promise<void> {
  const tile = state.tiles[place];
  const slide = stripElement().children[place];
  if (tile == null || slide == null || state.drawn.has(place)) {
    return;
  }
  state.drawn.add(place);
  const page = slide.firstElementChild ?? slide;
  const loading = loadingOf(page);
  if (loading.dataset.loading === FAILED_TEXT) {
    setLoadingState(loading, LoadingState.LOADING);
  }
  const canvas = await largePage(tile, page);
  setLoadingState(loading, canvas == null ? LoadingState.FAILED : LoadingState.READY);
  if (canvas == null) {
    state.drawn.delete(place);
    return;
  }
  canvas.className = 'page-viewer-picture';
  canvas.dataset.largePage = '';
  loading.before(canvas);
  if (!isMotionReduced()) {
    canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: durations.appear });
  }
}

async function largePage(
  { sample }: PageTile,
  { clientHeight, clientWidth }: Element,
): Promise<HTMLCanvasElement | null> {
  const scale = drawingScale(SHARPNESS);
  const book = await state.bookOf();
  const page = book?.pages[samplePageNumber(sample, book) - 1];
  if (page == null) {
    return null;
  }
  const canvas = newCanvas({
    height: Math.round(clientHeight * scale),
    width: Math.round(clientWidth * scale),
  });
  return (await page.drawOn(canvas)) ? canvas : null;
}

async function fly(tile: PageTile, place: number, isOpening: boolean): Promise<void> {
  const page = stripElement().children[place]?.firstElementChild;
  if (page == null || isMotionReduced()) {
    return;
  }
  const from = tile.element.getBoundingClientRect();
  const to = page.getBoundingClientRect();
  const scale = from.width / Math.max(1, to.width);
  const away = {
    transform: `translate(${String(from.left - to.left)}px, ${String(from.top - to.top)}px) scale(${String(scale)})`,
  };
  const timing = {
    duration: isOpening ? durations.open : durations.close,
    easing: FLY_EASING,
    fill: isOpening ? 'none' : 'forwards',
  } as const;
  const frames = isOpening ? [away, { transform: 'none' }] : [{ transform: 'none' }, away];
  const night = isOpening ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }];
  state.night?.cancel();
  state.night = elementOf('page-viewer-night', HTMLElement).animate(night, timing);
  await page.animate(frames, timing).finished;
}

function isViewerOpen(): boolean {
  return viewerElement().hidden === false;
}

function leave(): void {
  leaveViewer().catch(ignoreFailure);
}

async function leaveViewer(): Promise<void> {
  const place = shownPlace();
  const tile = state.tiles[place];
  if (state.isClosing || tile == null) {
    return;
  }
  state.isClosing = true;
  await fly(tile, place, false);
  closePageViewer();
  tile.element.focus({ preventScroll: true });
}

function shownPlace(): number {
  const { clientWidth, scrollLeft } = stripElement();
  return clamp(Math.round(scrollLeft / Math.max(1, clientWidth)), 0, state.tiles.length - 1);
}

function slideOf({ art, isReady }: PageTile): HTMLElement {
  const slide = document.createElement('div');
  const page = document.createElement('div');
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { className: 'page-viewer-picture', height: art.height, width: art.width });
  canvasContext(canvas).drawImage(art, 0, 0);
  Object.assign(slide, { className: 'page-viewer-slide' });
  Object.assign(page, { className: 'page-viewer-paper' });
  page.append(canvas);
  page.insertAdjacentHTML(
    'beforeend',
    loadingHtml({
      drawing: LoadingDrawing.PAPER,
      failure: bookTexts.pageFailure,
      text: bookTexts.openingPage,
    }),
  );
  if (isReady) {
    setLoadingState(loadingOf(page), LoadingState.READY);
  }
  slide.append(page);
  return slide;
}

function stripElement(): HTMLElement {
  return elementOf('page-viewer-strip', HTMLElement);
}

function turn(step: number): void {
  const strip = stripElement();
  strip.scrollTo({
    behavior: isMotionReduced() ? 'auto' : 'smooth',
    left: (shownPlace() + step) * strip.clientWidth,
  });
}

function viewerElement(): HTMLElement {
  return elementOf('page-viewer', HTMLElement);
}

export type EnlargedTile = { tile: PageTile; tiles: ReadonlyArray<PageTile> };

type ViewerState = {
  bookOf: () => Promise<SampledBook | null>;
  drawn: Set<number>;
  isClosing: boolean;
  night: Animation | null;
  tiles: ReadonlyArray<PageTile>;
};
