import type { OpeningPath } from '#source/client/scenes/opening/opening-paths';
import { Store } from '#source/client/app/store';

export enum OpeningBeginning {
  END = 'end',
  FILM = 'film',
}

export const shownOpening = new Store<ShownOpening | null>(null);

type OpeningActions = {
  onChoose: (path: OpeningPath) => void;
  onClose: () => void;
  onShare: () => void;
};

type OpeningStart = { beginning: OpeningBeginning; id: string; number: number };

export type ShownOpening = OpeningActions & OpeningStart;
