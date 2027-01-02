import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { Spotlight } from '#source/client/design-system/spotlight';
import { useTourWalk } from '#source/client/features/tour/use-tour-walk';
import { tourTexts } from '#source/client/texts/tour-texts';
import { leaveTour } from '#source/client/tour/tour-end';
import { tourSteps } from '#source/client/tour/tour-steps';

const OPENING_SELECTOR = '[data-element="opening"]';

export function TourScreen({ onClose }: ScreenProps): ReactNode {
  const steps = useMemo(() => tourSteps(), []);
  const walk = useTourWalk({ onClose, onLeave: leaveTour, steps });
  const { index, step } = walk;
  return (
    <Spotlight
      content={{
        count: tourTexts.step(index + 1, steps.length),
        label: tourTexts.label,
        next: step.next,
        onNext: walk.handleNext,
        onSkip: leaveTour,
        skip: index + 1 === steps.length ? null : tourTexts.skip,
        text: step.text,
        title: step.title,
      }}
      isPaused={isOpeningShown}
      onLightPress={walk.handleLightPress}
      onMissing={walk.handleMissing}
      step={index}
      target={step.target}
    />
  );
}

function isOpeningShown(): boolean {
  return document.querySelector(OPENING_SELECTOR) != null;
}
