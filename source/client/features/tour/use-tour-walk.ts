import { useEffect, useState } from 'react';
import type { StepMaker, TourStep } from '#source/client/tour/tour-steps';
import { viewportElement } from '#source/client/page/areas';

const nowhere: TourStep = { next: '', target: () => null, text: '', title: '' };

export function useTourWalk({ onClose, onLeave, steps }: TourWalkStart): TourWalk {
  const [{ index, step }, setShown] = useState<ShownStep>(() => shownStep(steps, 0));
  useEffect(() => revealTarget(step), [step]);
  const show = (next: number): void => setShown(shownStep(steps, next));
  const handleMissing = (): void => {
    if (index === 0) {
      onClose();
    } else {
      show(index - 1);
    }
  };
  const handleNext = (): void => {
    if (index + 1 === steps.length) {
      onLeave();
      step.onNext?.();
    } else {
      step.onNext?.();
      show(index + 1);
    }
  };
  const handleLightPress = (): void => {
    if (step.onTouch == null) {
      handleNext();
    } else {
      onClose();
      step.onTouch();
    }
  };
  return { handleLightPress, handleMissing, handleNext, index, step };
}

function revealTarget(step: TourStep): void {
  const element = step.target();
  const viewport = viewportElement();
  if (viewport.contains(element)) {
    viewport.scrollIntoView({ block: 'nearest' });
  } else {
    element?.scrollIntoView({ block: 'center' });
  }
}

function shownStep(steps: ReadonlyArray<StepMaker>, index: number): ShownStep {
  return { index, step: steps[index]?.() ?? nowhere };
}

type ShownStep = { index: number; step: TourStep };

type TourWalk = {
  handleLightPress: () => void;
  handleMissing: () => void;
  handleNext: () => void;
  index: number;
  step: TourStep;
};

type TourWalkStart = { onClose: () => void; onLeave: () => void; steps: ReadonlyArray<StepMaker> };
