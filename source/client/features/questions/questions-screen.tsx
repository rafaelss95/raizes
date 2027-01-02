import type { ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import type { ListPlace, QuestionPlace } from '#source/client/questions/question-place';
import type { QuestionsState } from '#source/client/questions/questions-flow';
import type { RequestScreen } from '#source/client/questions/request-flow';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { useStore } from '#source/client/app/use-store';
import { Button, ButtonLook } from '#source/client/design-system/button';
import { Stack } from '#source/client/design-system/layout';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { isGuest } from '#source/client/family/family-store';
import { AdminLock } from '#source/client/features/common/admin-lock';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { InquiryDetail } from '#source/client/features/common/inquiry-detail';
import { PageWindow } from '#source/client/features/common/page-window';
import { FindFoot } from '#source/client/features/questions/find-foot';
import { DiaryTab, InquiriesTab } from '#source/client/features/questions/journal-tab';
import { QuestionDetail } from '#source/client/features/questions/question-detail';
import { QuestionList } from '#source/client/features/questions/question-list';
import { RequestFoot, RequestView } from '#source/client/features/questions/request-view';
import { pendingCount } from '#source/client/journal/inquiry-status';
import { kindFields } from '#source/client/questions/kind-filter';
import {
  canRequest,
  PlaceKind,
  placeOf,
  REQUEST_VALUE,
} from '#source/client/questions/question-place';
import { canReviewQuestion } from '#source/client/questions/question-right';
import { QuestionTab, questionTabs } from '#source/client/questions/question-tab';
import { questions } from '#source/client/questions/questions';
import {
  beginQuestions,
  chooseKinds,
  chooseTab,
  goBack,
  openFrom,
  questionsStore,
} from '#source/client/questions/questions-flow';
import { requestStore } from '#source/client/questions/request-flow';
import { waitingQuestions } from '#source/client/questions/waiting-finds';
import { journalTexts } from '#source/client/texts/journal-texts';
import { questionsTexts } from '#source/client/texts/questions-texts';
import { requestTexts } from '#source/client/texts/request-texts';

const tabTexts = {
  [QuestionTab.INQUIRIES]: journalTexts.tabInquiries,
  [QuestionTab.JOURNAL]: journalTexts.tabJournal,
  [QuestionTab.OPEN]: questionsTexts.tabOpen,
} satisfies Record<QuestionTab, string>;

export function QuestionsScreen({ value }: ScreenProps): ReactNode {
  useLayoutEffect(beginQuestions, []);
  const state = useStore(questionsStore);
  const request = useStore(requestStore);
  const place = placeOf(value, state.journal);
  const isList = place.kind === PlaceKind.LIST;
  return (
    <PageWindow
      foot={footOf(place, state, request)}
      height={WindowHeight.STEADY}
      isLive
      onTitlePress={isList ? undefined : goBack}
      title={state.isFromRequest ? requestTexts.title : questionsTexts.title}
      top={isList ? topOf(place, state) : null}
    >
      <PlaceBody place={place} state={state} />
    </PageWindow>
  );
}

function footOf(place: QuestionPlace, state: QuestionsState, request: RequestScreen): ReactNode {
  switch (place.kind) {
    case PlaceKind.INQUIRY:
      return null;
    case PlaceKind.LIST:
      return canRequest() ? <RequestButton /> : null;
    case PlaceKind.QUESTION:
      return canReviewQuestion(place.question, state.role) ? (
        <FindFoot key={place.question.id} question={place.question} state={state} />
      ) : null;
    case PlaceKind.REQUEST:
      return request.plan == null || request.plan.next.length === 0 ? null : (
        <RequestFoot plan={request.plan} request={request} />
      );
  }
}

function ListBody({ place: { kinds, tab }, state }: ListBodyProps): ReactNode {
  switch (tab) {
    case QuestionTab.INQUIRIES:
      return <InquiriesTab state={state} />;
    case QuestionTab.JOURNAL:
      return <DiaryTab state={state} />;
    case QuestionTab.OPEN:
      return <QuestionList kinds={kinds} />;
  }
}

function PlaceBody({ place, state }: PlaceBodyProps): ReactNode {
  switch (place.kind) {
    case PlaceKind.INQUIRY:
      return (
        <InquiryDetail inquiry={place.inquiry} now={state.openedAt} onOpenQuestion={openFrom} />
      );
    case PlaceKind.LIST:
      return <ListBody place={place} state={state} />;
    case PlaceKind.QUESTION:
      return <QuestionDetail key={place.question.id} question={place.question} state={state} />;
    case PlaceKind.REQUEST:
      return <RequestView />;
  }
}

function QuestionTabs({ chosen, state: { finds, journal } }: QuestionTabsProps): ReactNode {
  const counts = {
    [QuestionTab.INQUIRIES]: pendingCount(journal) + waitingQuestions(finds).length,
    [QuestionTab.JOURNAL]: 0,
    [QuestionTab.OPEN]: questions().length,
  } satisfies Record<QuestionTab, number>;
  return (
    <Tabs
      chosen={chosen}
      label={questionsTexts.tabsLabel}
      onChoose={chooseTab}
      tabs={questionTabs.map((value) => ({ count: counts[value], label: tabTexts[value], value }))}
    />
  );
}

function RequestButton(): ReactNode {
  return (
    <Button look={ButtonLook.MARKED} onPress={() => openFrom(REQUEST_VALUE)}>
      {requestTexts.open}
      <AdminLock isOwnerOnly />
    </Button>
  );
}

function TabFilters({ kinds, tab }: TabFiltersProps): ReactNode {
  switch (tab) {
    case QuestionTab.INQUIRIES:
    case QuestionTab.JOURNAL:
      return null;
    case QuestionTab.OPEN:
      return <FilterFields fields={kindFields(kinds, chooseKinds)} />;
  }
}

function topOf({ kinds, tab }: ListPlace, state: QuestionsState): ReactNode {
  return (
    <Stack>
      {isGuest() ? null : <QuestionTabs chosen={tab} state={state} />}
      <TabFilters kinds={kinds} tab={tab} />
    </Stack>
  );
}

type ListBodyProps = { place: ListPlace; state: QuestionsState };

type PlaceBodyProps = { place: QuestionPlace; state: QuestionsState };

type QuestionTabsProps = { chosen: QuestionTab; state: QuestionsState };

type TabFiltersProps = Omit<ListPlace, 'kind'>;
