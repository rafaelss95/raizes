import type { UIEvent } from 'react';
import { useState } from 'react';
import type { RowsAbove } from '#source/client/design-system/rows-above';
import { PAGE_LENGTH, SCREENS_AHEAD, useRowsAbove } from '#source/client/design-system/rows-above';

export function useChosenRows(chosenPlace: number): ChosenRows {
  const growth = useGrowth(chosenPlace);
  const above = useRowsAbove(chosenPlace);
  return {
    above,
    handleOpenChangeComplete: (isOpen): void => {
      growth.handleRestart();
      above.handleClose(isOpen);
    },
    handleScroll: (event): void => {
      growth.handleScroll(event);
      above.handleScroll(event.currentTarget);
    },
    handleTyping: (searchText): void => {
      growth.handleRestart();
      if (searchText.length > 0) {
        above.handleTyping();
      }
    },
    length: growth.length,
  };
}

export function useGrowth(shownIndex: number): Growth {
  const shortest = shownIndex + PAGE_LENGTH;
  const [length, setLength] = useState(shortest);
  return {
    handleRestart: (): void => setLength(shortest),
    handleScroll: ({ currentTarget: { clientHeight, scrollHeight, scrollTop } }): void => {
      if (scrollHeight - scrollTop - clientHeight < clientHeight * SCREENS_AHEAD) {
        setLength((current) => current + PAGE_LENGTH);
      }
    },
    length: Math.max(length, shortest),
  };
}

type ChosenRows = {
  above: RowsAbove;
  handleOpenChangeComplete: (isOpen: boolean) => void;
  handleScroll: (event: UIEvent<HTMLElement>) => void;
  handleTyping: (searchText: string) => void;
  length: number;
};

type Growth = {
  handleRestart: () => void;
  handleScroll: (event: UIEvent<HTMLElement>) => void;
  length: number;
};
