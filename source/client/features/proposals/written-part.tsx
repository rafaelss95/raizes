import type { ReactNode } from 'react';
import { Fragment } from 'react';
import type { Answers } from '#source/client/proposals/doubt-tokens';
import type { Review } from '#source/client/proposals/proposal-flow';
import type { Reading, TextRange } from '#source/client/proposals/proposal-reading';
import { Hint } from '#source/client/design-system/form';
import { ReviewPart } from '#source/client/design-system/review-parts';
import { ReviewText, ReviewWordLook } from '#source/client/design-system/review-text';
import { answerOf } from '#source/client/proposals/doubt-tokens';
import { lookAt } from '#source/client/proposals/proposal-flow';
import { writtenLines } from '#source/client/proposals/proposal-reading';
import { proposalTexts } from '#source/client/texts/proposal-texts';

export function WrittenPart({ review }: WrittenPartProps): ReactNode {
  const { active, answers, proposal } = review;
  return (
    <ReviewPart part="written" title={proposalTexts.written}>
      <ReviewText.Root>
        {writtenLines(proposal.reading).map(({ pieces, range, space }) => (
          <Fragment key={range.start}>
            <ReviewText.Line onPress={() => lookAt(range)}>
              {pieces.map((piece) => (
                <Piece active={active} answers={answers} key={piece.start} piece={piece} />
              ))}
            </ReviewText.Line>
            {space}
          </Fragment>
        ))}
      </ReviewText.Root>
      <Hint>{proposalTexts.phraseHint}</Hint>
    </ReviewPart>
  );
}

function MarkedPiece({ active, piece: { start, text } }: MarkedPieceProps): ReactNode {
  const from = Math.min(Math.max(active.start - start, 0), text.length);
  const to = Math.max(Math.min(active.end - start, text.length), from);
  return from === to ? (
    text
  ) : (
    <>
      {text.slice(0, from)}
      <ReviewText.Mark>{text.slice(from, to)}</ReviewText.Mark>
      {text.slice(to)}
    </>
  );
}

function Piece({ active, answers, piece }: PieceProps): ReactNode {
  const { doubtId, personId } = piece;
  if (doubtId != null) {
    return (
      <ReviewText.Word
        look={answers.has(doubtId) ? ReviewWordLook.ANSWERED : ReviewWordLook.UNREAD}
      >
        {answerOf(doubtId, answers)}
      </ReviewText.Word>
    );
  }
  const marked = <MarkedPiece active={active} piece={piece} />;
  return personId == null ? marked : <ReviewText.Known>{marked}</ReviewText.Known>;
}

type MarkedPieceProps = { active: TextRange; piece: Reading['pieces'][number] };

type PieceAnswers = { answers: Answers };

type PieceProps = MarkedPieceProps & PieceAnswers;

type WrittenPartProps = { review: Review };
