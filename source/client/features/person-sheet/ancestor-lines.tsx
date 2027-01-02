import type { ReactNode } from 'react';
import type { AncestorLine } from '#source/client/family/ancestor-numbers';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { MoreFold } from '#source/client/design-system/more-fold';
import { LargeNumber, NumberLines } from '#source/client/design-system/number-lines';
import {
  ancestorLines,
  isProbableLine,
  meetingLineCount,
  sharedStepCount,
} from '#source/client/family/ancestor-numbers';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import { GlossaryText } from '#source/client/features/common/glossary-area';
import { SheetLine, SheetTopic } from '#source/client/features/person-sheet/sheet-line';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const SHOWN_LINE_COUNT = 3;

export function AncestorNumberLines({ personId }: AncestorNumberProps): ReactNode {
  const lines = ancestorLines(viewState.rootId, personId);
  const [first] = lines;
  return first == null ? null : (
    <>
      <SheetLine label={ancestorNumberTexts.heading} topic={SheetTopic.NUMBER}>
        <LargeNumber>
          <GlossaryText>{ancestorNumberTexts.number(first.number)}</GlossaryText>
        </LargeNumber>
      </SheetLine>
      {lines.length === 1 ? null : <RepeatedLines lines={lines} personId={personId} />}
    </>
  );
}

function LineSteps({ line, sharedCount }: LineStepsProps): ReactNode {
  const names = line.ids.slice(Math.max(0, sharedCount - 1)).map((id) => firstName(id));
  return (
    <NumberLines.Line
      doubt={
        isProbableLine(line) ? (
          <GlossaryText>{ancestorNumberTexts.probableLine}</GlossaryText>
        ) : null
      }
      number={<GlossaryText>{ancestorNumberTexts.number(line.number)}</GlossaryText>}
    >
      <GlossaryText>{ancestorNumberTexts.steps(names)}</GlossaryText>
    </NumberLines.Line>
  );
}

function LineRows({ lines, sharedCount }: LineRowsProps): ReactNode {
  return (
    <NumberLines.Root>
      {lines.map((line) => (
        <LineSteps key={line.number} line={line} sharedCount={sharedCount} />
      ))}
    </NumberLines.Root>
  );
}

function RepeatedLines({ lines, personId }: RepeatedLinesProps): ReactNode {
  const sharedCount = sharedStepCount(lines);
  const hidden = lines.slice(SHOWN_LINE_COUNT);
  const count = meetingLineCount(viewState.rootId, personId);
  return (
    <SheetLine label={ancestorNumberTexts.linesHeading} topic={SheetTopic.LINES}>
      <NumberLines.Title badge={count === 0 ? null : ancestorNumberTexts.badge(count)}>
        <GlossaryText>{repeatedText(personId, lines.length)}</GlossaryText>
      </NumberLines.Title>
      <LineRows lines={lines.slice(0, SHOWN_LINE_COUNT)} sharedCount={sharedCount} />
      {hidden.length === 0 ? null : (
        <MoreFold label={panelCopy.seeMore(hidden.length)}>
          <LineRows lines={hidden} sharedCount={sharedCount} />
        </MoreFold>
      )}
    </SheetLine>
  );
}

function repeatedText(id: string, count: number): string {
  const { rootId } = viewState;
  const word = byGender(id, ancestorNumberTexts.ancestorWords);
  return isViewer(rootId)
    ? ancestorNumberTexts.ofViewer(byGender(id, ancestorNumberTexts.possessive), word, count)
    : ancestorNumberTexts.ofPerson(word, firstName(rootId), count);
}

type AncestorNumberProps = { personId: string };

type LineRowsProps = { lines: ReadonlyArray<AncestorLine>; sharedCount: number };

type LineStepsProps = { line: AncestorLine; sharedCount: number };

type RepeatedLinesProps = { lines: ReadonlyArray<AncestorLine>; personId: string };
