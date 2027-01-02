import type { ReactNode } from 'react';
import type { AreaMap } from '#source/client/design-system/area-map';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { showWindow, WindowName } from '#source/client/app/open-windows';
import { viewState } from '#source/client/app/view-state';
import { LockedRow, OpeningRow, TurnRow } from '#source/client/design-system/choice-row';
import { ChosenShare } from '#source/client/design-system/chosen-share';
import { partNames } from '#source/client/features/book/part-names';
import { slotArea } from '#source/client/features/book/use-page-moves';
import { countPages } from '#source/client/scenes/book/book-counts';
import { bookItems } from '#source/client/scenes/book/book-items';
import { measureChangedBook } from '#source/client/scenes/book/book-measure';
import {
  choosePart,
  fixedParts,
  keptIds,
  shareOf,
} from '#source/client/scenes/book/book-selection';
import { bookOrder, isPicked } from '#source/client/scenes/book/book-types';
import { bookPickerTexts, chosenOfText } from '#source/client/texts/book-picker-texts';
import { bookTexts, pageCountText } from '#source/client/texts/book-texts';

export function BookRows({ areas, openPart }: BookRowsProps): ReactNode {
  return bookOrder.map((part) => {
    const share = shareOf(part);
    const row = {
      detail: detailOf(part, share),
      name: partNames[part],
      slot: areas.mark(slotArea(part)),
    };
    if (fixedParts.has(part)) {
      return (
        <LockedRow
          detail={row.detail}
          key={part}
          name={row.name}
          reason={bookTexts.alwaysEnters}
          slot={row.slot}
        />
      );
    }
    const turn = (): void => {
      choosePart(part, share === ChosenShare.NONE);
      measureChangedBook();
    };
    return isPicked(part) ? (
      <OpeningRow
        detail={row.detail}
        isOpen={part === openPart}
        key={part}
        name={row.name}
        onOpen={() => showWindow(WindowName.BOOK, part)}
        onTurn={turn}
        openLabel={bookPickerTexts.choose}
        share={share}
        slot={row.slot}
      />
    ) : (
      <TurnRow
        detail={row.detail}
        key={part}
        name={row.name}
        onTurn={turn}
        share={share}
        slot={row.slot}
      />
    );
  });
}

function detailOf(part: (typeof bookOrder)[number], share: ChosenShare): string {
  const count = countPages(part);
  const texts = [
    count == null ? [] : pageCountText(count, share !== ChosenShare.NONE),
    isPicked(part) && share === ChosenShare.SOME ? keptText(part) : [],
  ];
  return texts.flat().join(', ');
}

function keptText(part: PickedPart): string {
  return chosenOfText(keptIds(part).size, bookItems(part, viewState.rootId).length);
}

type BookRowsProps = { areas: AreaMap; openPart: PickedPart | null };
