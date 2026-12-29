const QUICK_LOADING_IN_MILLISECONDS = 240;
const THUMBNAIL_SELECTOR = '.document-thumbnail';

export enum PictureState {
  BROKEN = 'broken',
  LOADING = 'loading',
  READY = 'ready',
  WAITING = 'waiting',
}

export function setPictureState(element: HTMLElement, state: PictureState): void {
  Object.assign(element.dataset, { picture: state });
}

export function startThumbnails(): void {
  listenToThumbnails('error', PictureState.BROKEN);
  listenToThumbnails('load', PictureState.READY);
}

export function waitForPicture(element: HTMLElement): void {
  setPictureState(element, PictureState.WAITING);
  setTimeout(() => {
    switch (element.dataset.picture ?? '') {
      case PictureState.WAITING:
        setPictureState(element, PictureState.LOADING);
        break;
    }
  }, QUICK_LOADING_IN_MILLISECONDS);
}

function listenToThumbnails(type: string, state: PictureState): void {
  document.addEventListener(
    type,
    ({ target }) => {
      const thumbnail =
        target instanceof Element ? target.closest<HTMLElement>(THUMBNAIL_SELECTOR) : null;
      if (thumbnail != null) {
        setPictureState(thumbnail, state);
      }
    },
    true,
  );
}
