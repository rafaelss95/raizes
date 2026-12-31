import type { ShareCard } from '#source/client/scenes/share/share-card';
import { pageAction } from '#source/client/app/page-actions';
import { canSendFile, sendFile } from '#source/client/app/sent-file';
import { firstName, normalizedText } from '#source/client/family/names';
import { SMOOTH_EASING } from '#source/client/motion/easing';
import { elementOf, isMotionReduced } from '#source/client/page/dom';
import { drawnShareCard } from '#source/client/scenes/share/share-card';
import { shareCopy, shareFileName, shareImageAlt } from '#source/client/texts/share-texts';

const IMAGE_TYPE = 'image/png';
const SPACE_PATTERN = /\s+/gu;
const state: ImageState = { file: null, requestNumber: 0, sentence: '' };

export function forgetImage(): void {
  state.requestNumber += 1;
}

export async function showImageExport(id: string): Promise<boolean> {
  state.requestNumber += 1;
  const { requestNumber } = state;
  const isWanted = (): boolean => requestNumber === state.requestNumber;
  try {
    const card = await drawnShareCard(id);
    const picture = await pictureOf(card.canvas);
    if (isWanted()) {
      showCard(card, fileName(id), picture);
    }
    return true;
  } catch {
    if (isWanted()) {
      pageAction('showNotice')(shareCopy.drawingFailure);
    }
    return !isWanted();
  }
}

export function startImageExport(): void {
  elementOf('share-send', HTMLElement).addEventListener('click', sendImage);
}

function arrangeButtons(): void {
  const canSend = state.file != null && canSendFile(state.file);
  elementOf('share-send', HTMLElement).hidden = !canSend;
  elementOf('share-save', HTMLElement).classList.toggle('primary', !canSend);
}

function fileName(id: string): string {
  return shareFileName(normalizedText(firstName(id)).replaceAll(SPACE_PATTERN, '-'));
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
  sendFile(state.file, { text: state.sentence }).catch(() => {
    pageAction('showNotice')(shareCopy.shareFailure);
  });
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

type ImageState = { file: File | null; requestNumber: number; sentence: string };
