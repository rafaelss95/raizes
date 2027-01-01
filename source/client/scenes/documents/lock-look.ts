import type { FamilyDocument } from '#source/client/family/family-types';
import { isReservedDocument } from '#source/client/family/document-access';
import { documentTexts } from '#source/client/texts/documents-texts';

const LOCK_DRAWING =
  '<path d="M7.500 10.500V7.500a4.500 4.500 0 0 1 9 0v3"/><rect height="9.500" rx="2.200" width="13" x="5.500" y="10.500"/><path d="M12 14.300v2"/>';

export function lockIconHtml(className: string): string {
  return `<svg aria-hidden="true" class="${className}" viewBox="0 0 24 24">${LOCK_DRAWING}</svg>`;
}

export function lockedThumbnailHtml(): string {
  return `<span class="document-thumbnail locked-thumbnail"><svg aria-hidden="true" class="locked-page" preserveAspectRatio="xMidYMid slice" viewBox="0 34 120 65"><use href="#locked-page-drawing"/></svg><span class="locked-seal">${lockIconHtml('lock-drawing')}</span></span>`;
}

export function reservedBadgeHtml(document: FamilyDocument): string {
  return isReservedDocument(document)
    ? ` <span class="badge-slot"><span class="admin-badge reserved-badge">${lockIconHtml('lock-drawing')}${documentTexts.reserved}</span></span>`
    : '';
}
