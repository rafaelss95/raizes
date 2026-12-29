import type { ShareCard } from '#source/client/scenes/share/share-card';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { isHidden } from '#source/client/context-menu/hidden';
import { firstName, normalizedText } from '#source/client/family/names';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { openingPersonId } from '#source/client/scenes/opening/opening-film';
import { drawnShareCard } from '#source/client/scenes/share/share-card';
import { shareCopy, shareFileName, shareImageAlt } from '#source/client/texts/share-texts';

const IMAGE_TYPE = 'image/png';
const SPACE_PATTERN = /\s+/gu;
const state: ShareState = { file: null, focusBeforeOpening: null, sentence: '' };

export function startShare(): void {
  const dialog = shareDialog();
  registerPageActions({ openShare });
  elementOf('share-send', HTMLElement).addEventListener('click', sendImage);
  elementOf('opening-share', HTMLElement).addEventListener('click', openShare);
  dialog.addEventListener('click', ({ target }) => {
    if (target instanceof Element && (target === dialog || target.closest('[data-dismiss]'))) {
      closeShare();
    }
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && !isHidden(dialog)) {
        event.stopImmediatePropagation();
        closeShare();
      }
    },
    true,
  );
}

function arrangeButtons(): void {
  const saveButton = elementOf('share-save', HTMLElement);
  const canSend = state.file != null && canShareFile(state.file);
  elementOf('share-send', HTMLElement).hidden = !canSend;
  saveButton.classList.toggle('primary', !canSend);
}

function canShareFile(file: File): boolean {
  return 'canShare' in navigator && navigator.canShare({ files: [file] });
}

function closeShare(): void {
  shareDialog().hidden = true;
  if (state.focusBeforeOpening?.isConnected === true) {
    state.focusBeforeOpening.focus({ preventScroll: true });
  }
}

function fileName(id: string): string {
  return shareFileName(normalizedText(firstName(id)).replaceAll(SPACE_PATTERN, '-'));
}

function openShare(): void {
  const { activeElement } = document;
  state.focusBeforeOpening = activeElement instanceof HTMLElement ? activeElement : null;
  const id = openingPersonId() ?? viewState.rootId;
  showCardOf(id).catch(() => {
    pageAction('showNotice')(shareCopy.drawingFailure);
  });
}

function pictureOf(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob(resolve, IMAGE_TYPE);
  });
}

function sendImage(): void {
  if (state.file == null) {
    return;
  }
  sendFile(state.file).catch(() => {
    pageAction('showNotice')(shareCopy.shareFailure);
  });
}

async function sendFile(file: File): Promise<void> {
  try {
    await navigator.share({ files: [file], text: state.sentence });
  } catch (error) {
    const isGivenUp = error instanceof DOMException && error.name === 'AbortError';
    if (!isGivenUp) {
      throw error;
    }
  }
}

function shareDialog(): HTMLElement {
  return elementOf('share-modal', HTMLElement);
}

function showCard({ canvas, sentence }: ShareCard, name: string, picture: Blob | null): void {
  const image = elementOf('share-image', HTMLImageElement);
  const saveButton = elementOf('share-save', HTMLAnchorElement);
  state.sentence = `${sentence}.`;
  state.file = picture == null ? null : new File([picture], name, { type: IMAGE_TYPE });
  image.src = canvas.toDataURL(IMAGE_TYPE);
  image.alt = shareImageAlt(sentence);
  saveButton.href = image.src;
  saveButton.download = name;
  arrangeButtons();
  shareDialog().hidden = false;
  if (!isMotionReduced()) {
    image.animate(
      [
        { opacity: 0, transform: 'translateY(18px) scale(.96)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 520, easing: SMOOTH_EASING },
    );
  }
}

async function showCardOf(id: string): Promise<void> {
  const card = await drawnShareCard(id);
  showCard(card, fileName(id), await pictureOf(card.canvas));
}

type ShareState = { file: File | null; focusBeforeOpening: HTMLElement | null; sentence: string };
