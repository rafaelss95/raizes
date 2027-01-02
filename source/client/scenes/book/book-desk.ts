import { Store } from '#source/client/app/store';
import { BookStage } from '#source/client/design-system/book-stage';
import { hidePhrases } from '#source/client/scenes/book/book-phrases';
import { bookTexts } from '#source/client/texts/book-texts';

export const bookDesk = new Store<BookDesk>({
  file: null,
  isBusy: false,
  isReturning: false,
  note: { isError: false, text: bookTexts.enlarge },
  rootId: '',
  share: 0,
  stage: BookStage.CHOICES,
  status: '',
  visit: 0,
});

export function changeBookDesk(change: Partial<BookDesk>): void {
  bookDesk.change({ ...bookDesk.current(), ...change });
}

export function showBookChoices(): void {
  hidePhrases();
  changeBookDesk({
    note: { isError: false, text: bookTexts.enlarge },
    share: 0,
    stage: BookStage.CHOICES,
    status: '',
  });
}

export function showBookNote(text: string, isError = false): void {
  changeBookDesk({ note: { isError, text } });
}

export type BookDesk = {
  file: BookFile | null;
  isBusy: boolean;
  isReturning: boolean;
  note: BookNote;
  rootId: string;
  share: number;
  stage: BookStage;
  status: string;
  visit: number;
};

type BookFile = { address: string; name: string };

type BookNote = { isError: boolean; text: string };
