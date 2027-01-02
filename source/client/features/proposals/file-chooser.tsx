import type { ReactNode } from 'react';
import { ignoreFailure } from '#source/client/controls/elements';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import {
  FileButton,
  FileButtonLook,
  ReviewProblem,
} from '#source/client/design-system/review-parts';
import { openFile } from '#source/client/proposals/proposal-flow';
import { proposalTexts } from '#source/client/texts/proposal-texts';

const FILE_KINDS = '.json,application/json';

export function FileChooser({ problem }: FileChooserProps): ReactNode {
  return (
    <EmptyState
      hint={proposalTexts.chooseHint}
      picture={EmptyPicture.LENS}
      title={proposalTexts.chooseTitle}
    >
      {problem == null ? null : <ReviewProblem>{problem}</ReviewProblem>}
      <ProposalFile look={FileButtonLook.PRIMARY} text={proposalTexts.choose} />
    </EmptyState>
  );
}

export function ProposalFile({ look, text }: ProposalFileProps): ReactNode {
  return (
    <FileButton
      kinds={FILE_KINDS}
      look={look}
      onChoose={(file) => {
        openFile(file).catch(ignoreFailure);
      }}
    >
      {text}
    </FileButton>
  );
}

type FileChooserProps = { problem: string | null };

type ProposalFileProps = { look: FileButtonLook; text: string };
