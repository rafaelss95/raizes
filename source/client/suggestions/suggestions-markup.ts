import type { FamilySuggestion, SentFile } from '#source/client/suggestions/suggestions-client';
import { fileSizeText, isImageKind } from '#source/client/forms/attachment-rules';
import { iconHtml } from '#source/client/icons/icon';
import { escapedHtml } from '#source/client/page/dom';
import { openFileText, suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { ATTACHMENTS_PATH } from '#source/infrastructure/wire-format';

export function askedHtml({ recollectionId, subject }: FamilySuggestion): string {
  return recollectionId.length === 0
    ? ''
    : `<p class="suggestion-asked">${escapedHtml(subject)}</p>`;
}

export function fileHtml(file: SentFile): string {
  const { byteCount, id, kind, name } = file;
  const address = `${ATTACHMENTS_PATH}/${encodeURIComponent(id)}`;
  const picture = isImageKind(kind)
    ? `<img alt="" class="suggestion-picture" loading="lazy" src="${address}" />`
    : '';
  const size = byteCount === 0 ? '' : `, ${fileSizeText(byteCount)}`;
  return `<a aria-label="${escapedHtml(openFileText(name))}" class="suggestion-file" data-file="${escapedHtml(name)}" href="${address}">${picture}<span class="suggestion-clip">${iconHtml('clip', { className: 'clip-icon' })}${escapedHtml(name)}${size}</span></a>`;
}

export function retryHtml(failure: string): string {
  return `<div class="sheet-message"><p>${escapedHtml(failure)}</p><button class="button" data-retry type="button">${suggestionsTexts.retry}</button></div>`;
}
