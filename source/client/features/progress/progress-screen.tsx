import type { ReactNode } from 'react';
import { numberOrNull } from '@rafaelss95/toolkit/parsed-number';
import type { AncestorProof } from '#source/client/family/ancestor-proof';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { useFamily } from '#source/client/app/use-page-state';
import { HeadingSpace, Hint, SectionHeading } from '#source/client/design-system/section-heading';
import { Leading, Paragraph, TextSize, TextTone } from '#source/client/design-system/typography';
import { WindowHeight } from '#source/client/design-system/window';
import { ancestorProof } from '#source/client/family/ancestor-proof';
import { PageWindow } from '#source/client/features/common/page-window';
import { Generations } from '#source/client/features/progress/generations';
import { LineStops } from '#source/client/features/progress/line-stops';
import { explanationText, headlineText, sidesText } from '#source/client/progress/progress-facts';
import { progressTexts } from '#source/client/texts/progress-texts';
import { windowTitles } from '#source/client/texts/window-titles';

export function ProgressScreen({ onClose, value }: ScreenProps): ReactNode {
  useFamily();
  const proof = ancestorProof();
  return (
    <PageWindow height={WindowHeight.STEADY} title={windowTitles.progress}>
      <Headline proof={proof} />
      <Generations chosenDistance={numberOrNull(value)} generations={proof.generations} />
      <Hint>{explanationText(proof)}</Hint>
      {proof.stops.length === 0 ? null : (
        <>
          <SectionHeading space={HeadingSpace.WIDE}>{progressTexts.stops}</SectionHeading>
          <Hint space={HeadingSpace.WIDE}>{progressTexts.stopsHint}</Hint>
          <LineStops onLeave={onClose} stops={proof.stops} />
        </>
      )}
    </PageWindow>
  );
}

function Headline({ proof: { generations } }: HeadlineProps): ReactNode {
  const sides = sidesText(generations);
  return (
    <>
      <SectionHeading>{headlineText(generations)}</SectionHeading>
      {sides.length === 0 ? null : (
        <Paragraph leading={Leading.READING} size={TextSize.SIZE_15} tone={TextTone.SOFT}>
          {sides}
        </Paragraph>
      )}
    </>
  );
}

type HeadlineProps = { proof: AncestorProof };
