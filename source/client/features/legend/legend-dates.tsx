import type { ReactNode } from 'react';
import { Legend, LegendColumn } from '#source/client/design-system/legend';
import { YearsText } from '#source/client/design-system/tree/card-parts';
import { CrossText } from '#source/client/features/common/cross-text';
import { pageValues } from '#source/client/page/page-values';
import { pageCopy } from '#source/client/texts/page-texts';

const dates = [
  { sample: pageCopy.legendDateAliveSample(pageValues), text: pageCopy.legendDateAlive },
  { sample: pageCopy.legendDeceasedSample, text: pageCopy.legendDeceased },
  { sample: pageCopy.legendDateBirthSample(pageValues), text: pageCopy.legendDateBirth },
  { sample: pageCopy.legendDateDeathSample(pageValues), text: pageCopy.legendDateDeath },
  { sample: pageCopy.legendDateCitedSample(pageValues), text: pageCopy.legendDateCited },
] as const;

export function LegendDates(): ReactNode {
  return (
    <Legend.Group column={LegendColumn.SAMPLES} title={pageCopy.legendDatesHeading}>
      {dates.map(({ sample, text }) => (
        <Legend.Row
          key={text}
          sign={
            <YearsText>
              <CrossText text={sample} />
            </YearsText>
          }
        >
          {text}
        </Legend.Row>
      ))}
    </Legend.Group>
  );
}
