import { tellSessionEnded } from '#source/client/app/api-client';
import { isInstalledApp } from '#source/client/app/installed-app';
import { pageAction } from '#source/client/app/page-actions';
import { canSendFile, sendFile } from '#source/client/app/sent-file';
import { elementOf } from '#source/client/page/dom';
import { apiTexts } from '#source/client/texts/api-texts';
import { UnreadableFileError } from '#source/errors/unreadable-file-error';

const FILE_LINK = 'a[data-file]';
const TOO_LATE = 'NotAllowedError';

export function startFileLinks(): void {
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest(FILE_LINK) : null;
    if (!(link instanceof HTMLAnchorElement) || !isInstalledApp() || !('canShare' in navigator)) {
      return;
    }
    event.preventDefault();
    offerFile(link).catch(tellFailure);
  });
}

async function offerFile({ dataset, download, href }: HTMLAnchorElement): Promise<void> {
  const response = await fetch(href, { redirect: 'manual' });
  if (response.type === 'opaqueredirect') {
    tellSessionEnded();
    return;
  }
  if (!response.ok) {
    throw new UnreadableFileError();
  }
  const content = await response.blob();
  const file = new File([content], download || (dataset.file ?? ''), { type: content.type });
  if (!canSendFile(file)) {
    throw new UnreadableFileError();
  }
  try {
    await sendFile(file);
  } catch (error) {
    if (!isTooLate(error)) {
      throw error;
    }
    pageAction('showNotice')(apiTexts.fileReady, () => {
      sendFile(file).catch(tellFailure);
    });
    elementOf('notice-undo', HTMLElement).textContent = apiTexts.openFile;
  }
}

function isTooLate(error: unknown): boolean {
  return error instanceof DOMException && error.name === TOO_LATE;
}

function tellFailure(): void {
  pageAction('showNotice')(apiTexts.fileFailure);
}
