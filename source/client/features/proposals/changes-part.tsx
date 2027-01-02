import type { ReactNode } from 'react';
import type { ShownChange } from '#source/client/proposals/proposal-changes';
import type { Review } from '#source/client/proposals/proposal-flow';
import type { HistoryLine } from '#source/client/tree-changes/history-rows';
import { Hint } from '#source/client/design-system/form';
import {
  ReviewLine,
  ReviewNote,
  ReviewPart,
  TickCard,
  TickCards,
} from '#source/client/design-system/review-parts';
import { ChangeState } from '#source/client/proposals/change-state';
import { answeredText } from '#source/client/proposals/doubt-tokens';
import { chooseChange, lookAt, SendState, shownIn } from '#source/client/proposals/proposal-flow';
import { proposalTexts, stateTexts } from '#source/client/texts/proposal-texts';

export function ChangesPart({ review }: ChangesPartProps): ReactNode {
  const changes = shownIn(review);
  return (
    <ReviewPart part="changes" title={proposalTexts.changes}>
      {changes.length === 0 ? (
        <Hint>{proposalTexts.treeStays}</Hint>
      ) : (
        <TickCards>
          {changes.map((change) => (
            <ChangeCard change={change} key={change.id} review={review} />
          ))}
        </TickCards>
      )}
    </ReviewPart>
  );
}

function ChangeCard({ change, review }: ChangeCardProps): ReactNode {
  const { id, lines, quote, range, state, title } = change;
  const isOpen = state === ChangeState.OPEN;
  const reason = stateTexts[state];
  return (
    <TickCard
      isChosen={isOpen && review.chosen.has(id)}
      isLocked={!isOpen || review.state !== SendState.IDLE}
      onChange={(isChosen) => chooseChange(id, isChosen)}
      onPressQuote={() => lookAt(range)}
      quote={`"${answeredText(quote, review.answers)}"`}
      title={title}
    >
      {lines.map((line) => (
        <ChangedLine key={`${line.label} ${line.before} ${line.after}`} line={line} />
      ))}
      {reason == null ? null : <ReviewNote>{reason}</ReviewNote>}
    </TickCard>
  );
}

function ChangedLine({ line: { after, before, label } }: ChangedLineProps): ReactNode {
  return (
    <>
      <ReviewLine>{`${label.length === 0 ? '' : `${label}: `}${after}`}</ReviewLine>
      {before.length === 0 ? null : <ReviewNote>{`${proposalTexts.before}: ${before}`}</ReviewNote>}
    </>
  );
}

type ChangeCardProps = { change: ShownChange; review: Review };

type ChangedLineProps = { line: HistoryLine };

type ChangesPartProps = { review: Review };
