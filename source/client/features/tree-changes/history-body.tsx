import type { ReactNode } from 'react';
import type { TreeEntry } from '#source/client/tree-changes/change-types';
import type { LoadedEntries } from '#source/client/tree-changes/changes-client';
import { WaitingArea } from '#source/client/design-system/loading';
import { WindowMessage } from '#source/client/design-system/window-message';
import { HistoryList } from '#source/client/features/tree-changes/history-list';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';

export function HistoryBody(props: HistoryBodyProps): ReactNode {
  const { answer } = props;
  if (answer == null) {
    return <WaitingArea text={props.waitingText} />;
  }
  return answer.entries == null ? (
    <WindowMessage
      retry={{ label: suggestionsTexts.retry, onPress: props.onRetry }}
      text={answer.failure}
    />
  ) : (
    <HistoryList
      entries={answer.entries}
      onChange={props.onChange}
      onOpenPerson={props.onOpenPerson}
      personId={props.personId}
    />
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
