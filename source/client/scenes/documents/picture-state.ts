const THUMBNAIL_SELECTOR = '.document-thumbnail';

export enum PictureState {
  BROKEN = 'broken',
  LOADING = 'loading',
  READY = 'ready',
  WAITING = 'waiting',
}

export function startThumbnails(): void {
  listenToThumbnails('error', PictureState.BROKEN);
  listenToThumbnails('load', PictureState.READY);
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

function setPictureState(element: HTMLElement, state: PictureState): void {
  Object.assign(element.dataset, { picture: state });
}
