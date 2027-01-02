import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useStore } from '#source/client/app/use-store';
import { OpeningStory } from '#source/client/features/opening/opening-story';
import { shownOpening } from '#source/client/scenes/opening/shown-opening';

export function OpeningScreen(): ReactNode {
  const opening = useStore(shownOpening);
  useEffect(() => (): void => shownOpening.change(null), []);
  return opening == null ? null : <OpeningStory key={opening.number} opening={opening} />;
}
