import type { ReactNode } from 'react';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { LoadedEntries } from '#source/client/tree-changes/changes-client';
import { AnswerArea } from '#source/client/features/common/answer-area';
import { HistoryList } from '#source/client/features/tree-changes/history-list';

export function HistoryBody({ answer, ...props }: HistoryBodyProps): ReactNode {
  return (
    <AnswerArea
      answer={answer?.entries}
      failure={answer?.failure}
      onRetry={props.onRetry}
      waitingText={props.waitingText}
    >
      {(entries) => (
        <HistoryList
          entries={entries}
          onChange={props.onChange}
          onOpenPerson={props.onOpenPerson}
          personId={props.personId}
        />
      )}
    </AnswerArea>
  );
}

type HistoryBodyProps = {
  answer: LoadedEntries | null;
  onChange: (entries: ReadonlyArray<TreeEntry>) => void;
  onOpenPerson: (id: string) => void;
  onRetry: () => void;
  personId: string | null;
  waitingText: string;
};
