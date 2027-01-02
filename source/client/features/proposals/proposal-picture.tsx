import type { ReactNode } from 'react';
import type { Review } from '#source/client/proposals/proposal-flow';
import { ReviewPicture } from '#source/client/design-system/review-picture';
import { PictureView } from '#source/client/proposals/picture-view';
import { showView } from '#source/client/proposals/proposal-flow';
import { picturePages } from '#source/client/proposals/proposal-picture';
import { proposalTexts } from '#source/client/texts/proposal-texts';

const toLarge = { onPress: (): void => showView(PictureView.LARGE), text: proposalTexts.larger };
const toPhrase = { onPress: (): void => showView(PictureView.PHRASE), text: proposalTexts.phrase };
const toWhole = { onPress: (): void => showView(PictureView.WHOLE), text: proposalTexts.whole };
const viewButtons = {
  [PictureView.LARGE]: [toPhrase],
  [PictureView.PHRASE]: [toWhole],
  [PictureView.WHOLE]: [toPhrase, toLarge],
} satisfies Record<PictureView, unknown>;

export function ProposalPicture({
  review: { active, proposal, view },
}: ProposalPictureProps): ReactNode {
  return (
    <ReviewPicture
      buttons={viewButtons[view]}
      label={proposalTexts.picture}
      pages={picturePages(proposal, active, view)}
      view={view}
    />
  );
}

type ProposalPictureProps = { review: Review };
