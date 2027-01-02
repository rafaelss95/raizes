import type { ReactNode } from 'react';
import { useLayoutEffect, useMemo } from 'react';
import type { ReviewState } from '#source/client/suggestions/review-flow';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { WaitingArea } from '#source/client/design-system/loading';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { WindowMessage } from '#source/client/design-system/window-message';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { PageWindow } from '#source/client/features/common/page-window';
import { SuggestionDetail } from '#source/client/features/suggestions/suggestion-detail';
import { SuggestionFoot } from '#source/client/features/suggestions/suggestion-foot';
import { SuggestionList } from '#source/client/features/suggestions/suggestion-list';
import {
  chooseTab,
  openSuggestions,
  reviewStore,
  showSuggestion,
  startReview,
} from '#source/client/suggestions/review-flow';
import { SuggestionTab, suggestionTabs, tabOf } from '#source/client/suggestions/suggestion-tab';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

const tabTexts = {
  [SuggestionTab.RESOLVED]: suggestionsTexts.tabResolved,
  [SuggestionTab.TO_REVIEW]: suggestionsTexts.tabToReview,
  [SuggestionTab.WAITING]: suggestionsTexts.tabWaiting,
} satisfies Record<SuggestionTab, string>;
export function SuggestionsScreen({ onClose, value }: ScreenProps): ReactNode {
  useLayoutEffect(startReview, []);
  const review = useStore(reviewStore);
  const { failure, isLoading, isReviewer, suggestions, tab } = review;
  const opened = suggestions.find(({ id }) => id === value) ?? null;
  const isReady = !isLoading && failure == null;
  const isReceived = isReviewer && value.length === 0;
  return (
    <PageWindow
      foot={isReady ? footOf(opened, isReviewer, onClose) : null}
      height={WindowHeight.STEADY}
      isLive
      listKey={tab}
      mark={isReceived ? <AdminBadge /> : null}
      onTitlePress={value.length === 0 ? undefined : (): void => showSuggestion('')}
      title={isReceived ? suggestionsTexts.received : suggestionsTexts.sent}
      top={isReady && opened == null ? topOf(review) : null}
    >
      <ReviewBody onClose={onClose} opened={opened} openId={value} review={review} />
    </PageWindow>
  );
}

function footOf(
  opened: FamilySuggestion | null,
  isReviewer: boolean,
  onClose: () => void,
): ReactNode {
  if (opened == null) {
    return isReviewer ? null : <SuggestButton onClose={onClose} />;
  }
  return isReviewer || opened.status === SuggestionStatus.WAITING ? (
    <SuggestionFoot isReviewer={isReviewer} key={opened.id} suggestion={opened} />
  ) : null;
}

function ReviewBody({ onClose, opened, openId, review }: ReviewBodyProps): ReactNode {
  const { failure, isLoading, isReviewer, loadedAt, suggestions, tab } = review;
  if (isLoading) {
    return <WaitingArea text={suggestionsTexts.loading} />;
  }
  if (failure != null) {
    return (
      <WindowMessage
        retry={{ label: suggestionsTexts.retry, onPress: () => openSuggestions(openId) }}
        text={failure}
      />
    );
  }
  return opened == null ? (
    <SuggestionList
      now={loadedAt}
      reviewedTab={isReviewer ? tab : null}
      suggestions={suggestions}
    />
  ) : (
    <SuggestionDetail isReviewer={isReviewer} onClose={onClose} suggestion={opened} />
  );
}

function ReviewTabs({ suggestions, tab }: ReviewTabsProps): ReactNode {
  const counts = useMemo(() => {
    const countByTab = new Map<SuggestionTab, number>();
    for (const suggestion of suggestions) {
      const place = tabOf(suggestion);
      countByTab.set(place, (countByTab.get(place) ?? 0) + 1);
    }
    return countByTab;
  }, [suggestions]);
  return (
    <Tabs
      chosen={tab}
      label={suggestionsTexts.tabsLabel}
      onChoose={chooseTab}
      tabs={suggestionTabs.map((value) => ({
        count: counts.get(value),
        label: tabTexts[value],
        value,
      }))}
    />
  );
}

function SuggestButton({ onClose }: SuggestButtonProps): ReactNode {
  return (
    <Button
      look={ButtonLook.PRIMARY}
      onPress={() => {
        onClose();
        pageAction('openSuggestion')(null);
      }}
    >
      {suggestionsTexts.suggest}
    </Button>
  );
}

function topOf({ isReviewer, suggestions, tab }: ReviewState): ReactNode {
  return isReviewer ? <ReviewTabs suggestions={suggestions} tab={tab} /> : null;
}

type ReviewBodyProps = {
  onClose: () => void;
  openId: string;
  opened: FamilySuggestion | null;
  review: ReviewState;
};

type ReviewTabsProps = { suggestions: ReadonlyArray<FamilySuggestion>; tab: SuggestionTab };

type SuggestButtonProps = { onClose: () => void };
