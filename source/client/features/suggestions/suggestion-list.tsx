import type { ReactNode } from 'react';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { ClipText } from '#source/client/design-system/message';
import { MessageRows } from '#source/client/design-system/message-rows';
import { initials } from '#source/client/family/names';
import { StatusLine } from '#source/client/features/suggestions/status-line';
import { showSuggestion } from '#source/client/suggestions/review-flow';
import { SuggestionTab, tabOf } from '#source/client/suggestions/suggestion-tab';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { fileCountText, suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

const emptyLists = {
  [SuggestionTab.RESOLVED]: {
    hint: suggestionsTexts.noneResolvedHint,
    picture: EmptyPicture.CHECK,
    title: suggestionsTexts.noneResolved,
  },
  [SuggestionTab.TO_REVIEW]: {
    hint: suggestionsTexts.noneNewHint,
    picture: EmptyPicture.LETTER,
    title: suggestionsTexts.noneNew,
  },
  [SuggestionTab.WAITING]: {
    hint: suggestionsTexts.noneWaitingHint,
    picture: EmptyPicture.QUESTION,
    title: suggestionsTexts.noneWaiting,
  },
} satisfies Record<SuggestionTab, EmptyText>;
const ownEmptyList = {
  hint: suggestionsTexts.emptyOwnHint,
  picture: EmptyPicture.LETTER,
  title: suggestionsTexts.emptyOwn,
};

export function SuggestionList({ now, reviewedTab, suggestions }: SuggestionListProps): ReactNode {
  const shown =
    reviewedTab == null
      ? suggestions
      : suggestions.filter((suggestion) => tabOf(suggestion) === reviewedTab);
  if (shown.length === 0) {
    const { hint, picture, title } = reviewedTab == null ? ownEmptyList : emptyLists[reviewedTab];
    return <EmptyState hint={hint} picture={picture} title={title} />;
  }
  return (
    <MessageRows.Root>
      {shown.map((suggestion) => (
        <SuggestionRow
          isReviewer={reviewedTab != null}
          key={suggestion.id}
          now={now}
          suggestion={suggestion}
        />
      ))}
    </MessageRows.Root>
  );
}

function SuggestionRow({ isReviewer, now, suggestion }: SuggestionRowProps): ReactNode {
  const { authorName, createdAt, files, id, message, status, subject } = suggestion;
  const title = isReviewer ? authorName : subject;
  return (
    <MessageRows.Item
      date={createdAt}
      detail={isReviewer ? subject : ''}
      extract={message}
      letters={initials(title)}
      moment={shortMomentText(createdAt, now) ?? ''}
      onPress={() => showSuggestion(id)}
      title={title}
    >
      {files.length === 0 ? null : (
        <ClipText>{fileCountText(files.length, files.length === 1)}</ClipText>
      )}
      {isReviewer && status === SuggestionStatus.PENDING ? null : (
        <StatusLine isReviewer={isReviewer} status={status} />
      )}
    </MessageRows.Item>
  );
}

type EmptyText = { hint: string; picture: EmptyPicture; title: string };

type SuggestionListProps = {
  now: Date;
  reviewedTab: SuggestionTab | null;
  suggestions: ReadonlyArray<FamilySuggestion>;
};

type SuggestionRowProps = { isReviewer: boolean; now: Date; suggestion: FamilySuggestion };
