import type { ReactNode } from 'react';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { useStore } from '#source/client/app/use-store';
import { useAreaMap } from '#source/client/design-system/area-map';
import { BookRoom } from '#source/client/design-system/book-room';
import { HeadNote } from '#source/client/design-system/cover-panel';
import { WindowHeight, WindowValue, WindowWidth } from '#source/client/design-system/window';
import { BookFoot } from '#source/client/features/book/book-foot';
import { BookMaking } from '#source/client/features/book/book-making';
import { BookPages } from '#source/client/features/book/book-pages';
import { BookRows } from '#source/client/features/book/book-rows';
import { EnlargedPages } from '#source/client/features/book/enlarged-pages';
import { PartPicker } from '#source/client/features/book/part-picker';
import {
  useChosenParts,
  useEnlargedPage,
  useMeasuredBook,
} from '#source/client/features/book/use-book-view';
import { DeskArea } from '#source/client/features/book/use-page-moves';
import { PageWindow } from '#source/client/features/common/page-window';
import { bookCounts, totalPages } from '#source/client/scenes/book/book-counts';
import { bookDesk } from '#source/client/scenes/book/book-desk';
import { measureChangedBook } from '#source/client/scenes/book/book-measure';
import {
  bookSelection,
  chooseEverything,
  isEverythingChosen,
} from '#source/client/scenes/book/book-selection';
import { pickedPartOf } from '#source/client/scenes/book/book-types';
import { bookPickerTexts } from '#source/client/texts/book-picker-texts';
import { bookTexts, pageCountText } from '#source/client/texts/book-texts';
import { pageCopy } from '#source/client/texts/page-texts';

const everything = {
  label: bookPickerTexts.everything,
  onPress: (): void => {
    chooseEverything();
    measureChangedBook();
  },
};

export function BookWindow({ value }: ScreenProps): ReactNode {
  const { visit } = useStore(bookDesk);
  return <VisitedBook key={visit} openPart={pickedPartOf(value)} />;
}

function VisitedBook({ openPart }: VisitedBookProps): ReactNode {
  const { note, stage } = useStore(bookDesk);
  useStore(bookCounts);
  useStore(bookSelection);
  useMeasuredBook();
  const areas = useAreaMap();
  const chosen = useChosenParts();
  const { name, onLeft, onShow } = useEnlargedPage();
  const total = totalText();
  const viewer =
    name == null ? null : (
      <EnlargedPages areas={areas} chosen={chosen} name={name} onLeft={onLeft} onShow={onShow} />
    );
  return (
    <PageWindow
      aside={<HeadNote>{total}</HeadNote>}
      cover={
        openPart == null ? viewer : <PartPicker key={openPart} part={openPart} total={total} />
      }
      foot={<BookFoot />}
      height={WindowHeight.TALL}
      title={pageCopy.book}
      valueUse={WindowValue.COVER}
      width={WindowWidth.WIDE}
    >
      <BookRoom.Root stage={stage}>
        <BookRoom.Choices
          desk={areas.mark(DeskArea.DESK)}
          pages={<BookPages areas={areas} chosen={chosen} enlarged={name} onEnlarge={onShow} />}
        >
          <BookRows areas={areas} openPart={openPart} />
          <BookRoom.FootLine action={isEverythingChosen() ? null : everything} note={note} />
        </BookRoom.Choices>
        <BookMaking areas={areas} />
      </BookRoom.Root>
    </PageWindow>
  );
}

function totalText(): string {
  const total = totalPages();
  return total == null ? bookTexts.counting : pageCountText(total);
}

type VisitedBookProps = { openPart: PickedPart | null };
