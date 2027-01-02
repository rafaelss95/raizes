import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { Review } from '#source/client/proposals/proposal-flow';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { loadRole } from '#source/client/access/access-client';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { useAnswer } from '#source/client/app/use-answer';
import { useFamily } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { WaitingArea } from '#source/client/design-system/loading';
import { ReviewWindow } from '#source/client/design-system/review-window';
import { WindowMessage } from '#source/client/design-system/window-message';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { ANSWER_FIELD } from '#source/client/features/proposals/doubts-part';
import { FileChooser } from '#source/client/features/proposals/file-chooser';
import { ProposalPicture } from '#source/client/features/proposals/proposal-picture';
import { ProposalReview } from '#source/client/features/proposals/proposal-review';
import { submittedForm, textIn } from '#source/client/forms/written-form';
import {
  approve,
  proposalStore,
  readyIds,
  SendState,
  shownIn,
} from '#source/client/proposals/proposal-flow';
import { commonTexts } from '#source/client/texts/common-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { approveText, proposalTexts } from '#source/client/texts/proposal-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { isOwnerProfile } from '#source/infrastructure/access-profile';

export function ProposalScreen({ onClose }: ScreenProps): ReactNode {
  const { answer: role, askAgain } = useAnswer(loadOwnerRole);
  const { isReading, problem, review, reviewNumber, status } = useStore(proposalStore);
  const answerForm = useRef<HTMLFormElement>(null);
  useFamily();
  const handleApprove = (): void => {
    const form = answerForm.current;
    const answer = form == null ? null : textIn(submittedForm(form), ANSWER_FIELD);
    approve(answer).catch(ignoreFailure);
  };
  return (
    <ReviewWindow
      closeLabel={commonTexts.close}
      foot={
        review == null ? null : (
          <ProposalFoot onApprove={handleApprove} onLater={onClose} review={review} />
        )
      }
      listKey={String(reviewNumber)}
      mark={role == null ? null : <AdminBadge isOwnerOnly />}
      picture={review == null ? null : <ProposalPicture review={review} />}
      status={status}
      title={pageCopy.reviewDocument}
    >
      <ProposalBody isWaiting={isReading} onRetry={askAgain} role={role}>
        {review == null ? (
          <FileChooser problem={problem} />
        ) : (
          <ProposalReview answerForm={answerForm} key={reviewNumber} review={review} />
        )}
      </ProposalBody>
    </ReviewWindow>
  );
}

function ProposalBody({ children, isWaiting, onRetry, role }: ProposalBodyProps): ReactNode {
  if (role == null || isWaiting) {
    return <WaitingArea text={proposalTexts.opening} />;
  }
  return role.failure == null ? (
    children
  ) : (
    <WindowMessage
      retry={{ label: suggestionsTexts.retry, onPress: onRetry }}
      text={role.failure}
    />
  );
}

function ProposalFoot({ onApprove, onLater, review }: ProposalFootProps): ReactNode {
  const { isRetrying } = useStore(proposalStore);
  const changeCount = readyIds(shownIn(review), review).size;
  return (
    <>
      <Button onPress={onLater}>{proposalTexts.later}</Button>
      <Button
        isDisabled={review.state === SendState.SENDING}
        look={ButtonLook.PRIMARY}
        onPress={onApprove}
        part="approve"
      >
        {isRetrying ? proposalTexts.retry : approveText(changeCount)}
      </Button>
    </>
  );
}

async function loadOwnerRole(): Promise<RoleAnswer | null> {
  const role = await loadRole();
  if (role.failure == null && !isOwnerProfile(role.profile)) {
    closeWindow(WindowName.PROPOSAL);
    return null;
  }
  return role;
}

type ProposalBodyProps = {
  children: ReactNode;
  isWaiting: boolean;
  onRetry: () => void;
  role: RoleAnswer | null;
};

type ProposalFootProps = { onApprove: () => void; onLater: () => void; review: Review };

type RoleAnswer = Awaited<ReturnType<typeof loadRole>>;
