import { isInstalledApp } from '#source/client/app/installed-app';
import { pageAction } from '#source/client/app/page-actions';
import { canSendFile, sendFile } from '#source/client/app/sent-file';
import { apiTexts } from '#source/client/texts/api-texts';
import { UnreadableFileError } from '#source/errors/unreadable-file-error';

const FILE_LINK = 'a[data-file]';

export function startFileLinks(): void {
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest(FILE_LINK) : null;
    if (!(link instanceof HTMLAnchorElement) || !isInstalledApp() || !('canShare' in navigator)) {
      return;
    }
    event.preventDefault();
    offerFile(link).catch(() => {
      pageAction('showNotice')(apiTexts.fileFailure);
    });
  });
}

async function offerFile({ dataset, download, href }: HTMLAnchorElement): Promise<void> {
  const response = await fetch(href, { redirect: 'manual' });
  if (!response.ok) {
    throw new UnreadableFileError();
  }
  const content = await response.blob();
  const file = new File([content], download || (dataset.file ?? ''), { type: content.type });
  if (!canSendFile(file)) {
    throw new UnreadableFileError();
  }
  await sendFile(file);
}
