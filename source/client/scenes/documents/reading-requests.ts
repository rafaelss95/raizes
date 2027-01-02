import type { DocumentOpening } from '#source/client/app/page-actions';
import { openedWindow, WindowName } from '#source/client/app/open-windows';
import { Store } from '#source/client/app/store';
import { family } from '#source/client/family/family-store';
import { meetDocument } from '#source/client/family/met-documents';

export const readingRequests = new Store<ReadingRequest | null>(null);

export function openReading(id: string, opening: ReadingOpening = {}): void {
  if (family().documents.some((document) => document.id === id)) {
    const { number } = readingRequests.current() ?? { number: 0 };
    readingRequests.change({ id, number: number + 1, opening });
    openedWindow(WindowName.DOCUMENT, id);
    meetDocument(id);
  }
}

type OwnView = { isAsYourself?: boolean; isFromEnd?: boolean };

type ReadingOpening = DocumentOpening & OwnView;

export type ReadingRequest = { id: string; number: number; opening: ReadingOpening };
