import type { JourneyFilm } from '#source/client/scenes/journey/journey-film';
import { Store } from '#source/client/app/store';

export const shownJourney = new Store<ShownJourney | null>(null);

type JourneyActions = {
  onClose: () => void;
  onGone: () => void;
  onPerson: (id: string) => void;
  onTell: (id: string) => void;
};

type JourneyStart = { film: JourneyFilm; number: number };

export type ShownJourney = JourneyActions & JourneyStart;
