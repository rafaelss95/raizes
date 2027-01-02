import type { ReactNode } from 'react';
import { DetailLine } from '#source/client/design-system/detail-line';
import { Paragraph } from '#source/client/design-system/typography';
import { HelpLabel } from '#source/client/features/common/help';
import { pageCopy } from '#source/client/texts/page-texts';

export enum SheetTopic {
  CHILDREN = 'children',
  FILIATION = 'filiation',
  LINES = 'lines',
  NUMBER = 'number',
}

const topicTexts = {
  [SheetTopic.CHILDREN]: [pageCopy.childrenHelp, pageCopy.childrenNamesHelp],
  [SheetTopic.FILIATION]: [pageCopy.filiationHelp],
  [SheetTopic.LINES]: [pageCopy.linesHelp],
  [SheetTopic.NUMBER]: [pageCopy.numberHelp],
} satisfies Record<SheetTopic, ReadonlyArray<string>>;

export function ExplainedLabel({ label, topic }: ExplainedLabelProps): ReactNode {
  return (
    <HelpLabel label={label}>
      {topicTexts[topic].map((text) => (
        <Paragraph key={text}>{text}</Paragraph>
      ))}
    </HelpLabel>
  );
}

export function SheetLine({ children, label, topic }: SheetLineProps): ReactNode {
  return (
    <DetailLine label={topic == null ? label : <ExplainedLabel label={label} topic={topic} />}>
      {children}
    </DetailLine>
  );
}

type ExplainedLabelProps = { label: string; topic: SheetTopic };

type SheetLineProps = { children: ReactNode; label: string; topic?: SheetTopic };
