import type { ReactNode } from 'react';
import { useStore } from '#source/client/app/use-store';
import { BookStage } from '#source/client/design-system/book-stage';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { DownloadButton, DownloadStage } from '#source/client/design-system/download-button';
import { useWindowFocus } from '#source/client/design-system/focus';
import { bookDesk, showBookChoices } from '#source/client/scenes/book/book-desk';
import { createBook } from '#source/client/scenes/book/book-making';
import { bookTexts } from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const saveTexts = {
  [DownloadStage.FAILED]: pageCopy.saveBook,
  [DownloadStage.READY]: pageCopy.saveBook,
  [DownloadStage.WORKING]: pageCopy.saveBook,
} satisfies Record<DownloadStage, string>;

export function BookFoot(): ReactNode {
  const focusWindow = useWindowFocus();
  const { file, isBusy, isReturning, stage } = useStore(bookDesk);
  if (file == null || stage !== BookStage.READY) {
    return (
      <Button isDisabled={isBusy} look={ButtonLook.PRIMARY} onPress={createBook}>
        {isBusy ? bookTexts.creating : pageCopy.createBook}
      </Button>
    );
  }
  return (
    <>
      {isReturning ? (
        <Button
          onPress={() => {
            focusWindow();
            showBookChoices();
          }}
        >
          {pageCopy.createAnotherBook}
        </Button>
      ) : null}
      <DownloadButton file={{ ...file, stage: DownloadStage.READY }} texts={saveTexts} />
    </>
  );
}
