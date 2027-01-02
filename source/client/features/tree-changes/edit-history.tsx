import type { ReactNode } from 'react';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useAnswer } from '#source/client/app/use-answer';
import { isKnownPerson } from '#source/client/family/family-store';
import { HistoryBody } from '#source/client/features/tree-changes/history-body';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { loadTreeHistory } from '#source/client/tree-changes/changes-client';

export function EditHistory({ onRetry, personId }: EditHistoryProps): ReactNode {
  const { answer, setAnswer } = useAnswer(loadTreeHistory);
  return (
    <HistoryBody
      answer={answer}
      onChange={(entries) => {
        if (isKnownPerson(personId)) {
          setAnswer({ active: entries, entries, failure: null });
        } else {
          closeWindow(WindowName.EDIT);
        }
      }}
      onOpenPerson={(id) => {
        closeWindow(WindowName.EDIT);
        pageAction('openPerson')(id);
      }}
      onRetry={onRetry}
      personId={personId}
      waitingText={loadingTexts.edit}
    />
  );
}

type EditHistoryProps = { onRetry: () => void; personId: string };
