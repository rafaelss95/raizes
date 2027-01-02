import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useStore } from '#source/client/app/use-store';
import { JourneyView } from '#source/client/features/journey/journey-view';
import { shownJourney } from '#source/client/scenes/journey/shown-journey';

export function JourneyScreen(): ReactNode {
  const journey = useStore(shownJourney);
  useEffect(() => (): void => shownJourney.change(null), []);
  return journey == null ? null : <JourneyView journey={journey} key={journey.number} />;
}
