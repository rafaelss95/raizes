import type { ReactNode } from 'react';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { MessageLook, MessageText } from '#source/client/design-system/message';
import { MessageNote } from '#source/client/design-system/message-note';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';

export function SuggestionNote({ suggestion }: SuggestionNoteProps): ReactNode {
  if (suggestion == null) {
    return null;
  }
  const { authorName, files, message, recollectionId, subject } = suggestion;
  return (
    <MessageNote
      author={authorName}
      hint={files.length === 0 ? undefined : treeChangesTexts.attachmentsStay}
      text={message}
    >
      {recollectionId.length === 0 ? null : (
        <MessageText look={MessageLook.ASKED}>{subject}</MessageText>
      )}
    </MessageNote>
  );
}

type SuggestionNoteProps = { suggestion: FamilySuggestion | null };
