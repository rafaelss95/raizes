import type { ReactNode, RefObject } from 'react';
import type { Review } from '#source/client/proposals/proposal-flow';
import { Hint } from '#source/client/design-system/form';
import {
  FileButtonLook,
  ReviewPart,
  ReviewPartLook,
  ReviewTitle,
} from '#source/client/design-system/review-parts';
import { isReservedDocument } from '#source/client/family/document-access';
import { ChangesPart } from '#source/client/features/proposals/changes-part';
import { DoubtsPart } from '#source/client/features/proposals/doubts-part';
import { ProposalFile } from '#source/client/features/proposals/file-chooser';
import { PeoplePart } from '#source/client/features/proposals/people-part';
import { WrittenPart } from '#source/client/features/proposals/written-part';
import { proposalTexts } from '#source/client/texts/proposal-texts';

export function ProposalReview({ answerForm, review }: ProposalReviewProps): ReactNode {
  const { document, doubts } = review.proposal;
  const { location, title, year } = document;
  return (
    <>
      <ReviewPart>
        <ReviewTitle note={location} title={title.includes(year) ? title : `${title}, ${year}`} />
      </ReviewPart>
      <WrittenPart review={review} />
      {doubts.length === 0 ? null : <DoubtsPart answerForm={answerForm} review={review} />}
      <PeoplePart review={review} />
      <ChangesPart review={review} />
      <ReviewPart look={ReviewPartLook.NOTE}>
        <Hint>{isReservedDocument(document) ? proposalTexts.forFew : proposalTexts.forFamily}</Hint>
        <ProposalFile look={FileButtonLook.PLAIN} text={proposalTexts.chooseOther} />
      </ReviewPart>
    </>
  );
}

type ProposalReviewProps = { answerForm: RefObject<HTMLFormElement | null>; review: Review };
