import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { FormWindow } from '#source/client/features/common/form-window';
import type { EditorAccess } from '#source/client/features/tree-changes/editor-access';
import type { WrittenForm } from '#source/client/forms/written-form';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { FormAnswer } from '#source/client/tree-changes/form-answer';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { Tabs } from '#source/client/design-system/tabs';
import { WindowHeight } from '#source/client/design-system/window';
import { findPerson } from '#source/client/family/family-store';
import { AdminBadge } from '#source/client/features/common/admin-badge';
import { AnswerArea } from '#source/client/features/common/answer-area';
import { useFormWindow } from '#source/client/features/common/form-window';
import { PageWindow } from '#source/client/features/common/page-window';
import { EditFoot } from '#source/client/features/tree-changes/edit-foot';
import {
  EditForm,
  HYPOTHESIS_FIELD,
  MESSAGE_FIELD,
} from '#source/client/features/tree-changes/edit-form';
import { EditHistory } from '#source/client/features/tree-changes/edit-history';
import { PersonChooser } from '#source/client/features/tree-changes/person-chooser';
import { SuggestionNote } from '#source/client/features/tree-changes/suggestion-note';
import { isMarkedIn, textIn } from '#source/client/forms/written-form';
import { loadingTexts } from '#source/client/texts/loading-texts';
import { suggestionsTexts } from '#source/client/texts/suggestions-texts';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { subjectOf } from '#source/client/tree-changes/changed-family';
import { suggestedHypothesis } from '#source/client/tree-changes/edit-context';
import {
  chooseEditTab,
  editStore,
  openEdit,
  saveEdit,
} from '#source/client/tree-changes/edit-flow';
import { EditTab } from '#source/client/tree-changes/edit-tab';
import { readPersonForm } from '#source/client/tree-changes/person-form';
import { readRelativeForm } from '#source/client/tree-changes/relative-form';
import { SuggestionStatus } from '#source/infrastructure/wire-format';

const readers = {
  [EditTab.DATA]: readPersonForm,
  [EditTab.HISTORY]: null,
  [EditTab.RELATIVE]: readRelativeForm,
} satisfies Record<EditTab, unknown>;
const tabs = [
  { label: treeChangesTexts.tabData, value: EditTab.DATA },
  { label: treeChangesTexts.tabRelative, value: EditTab.RELATIVE },
  { label: treeChangesTexts.tabHistory, value: EditTab.HISTORY },
];

export function EditWindow({ access, personId, suggestion }: EditWindowProps): ReactNode {
  const { tab } = useStore(editStore);
  const form = useFormWindow(WindowName.EDIT);
  const isReady = access != null && access.failure == null;
  const context = useMemo(
    () => (isReady ? contextOf(personId, suggestion) : null),
    [isReady, personId, suggestion],
  );
  const handleRetry = (): void => openEdit(personId, suggestion);
  return (
    <PageWindow
      back={
        suggestion == null
          ? undefined
          : { label: suggestionsTexts.back, onPress: () => goBack(form, suggestion) }
      }
      foot={footOf(form, {
        hasForm: context != null,
        hasHistory: readers[tab] == null,
        newSuggestion: newSuggestionOf(suggestion),
      })}
      height={WindowHeight.STEADY}
      isLive
      listKey={`${personId} ${tab}`}
      mark={<AdminBadge />}
      title={context?.person.name ?? treeChangesTexts.edit}
      top={
        context == null ? null : (
          <Tabs
            chosen={tab}
            label={treeChangesTexts.tabsLabel}
            onChoose={(chosen) => openTab(form, chosen)}
            tabs={tabs}
          />
        )
      }
    >
      <EditBody
        access={access}
        context={context}
        form={form}
        onRetry={handleRetry}
        suggestion={suggestion}
        tab={tab}
      />
    </PageWindow>
  );
}

function EditBody({ access, context, suggestion, ...props }: EditBodyProps): ReactNode {
  return (
    <AnswerArea
      answer={access}
      failure={access?.failure}
      onRetry={props.onRetry}
      waitingText={loadingTexts.edit}
    >
      {() =>
        context == null ? (
          <PersonChooser suggestion={suggestion} />
        ) : (
          <TabBody context={context} form={props.form} onRetry={props.onRetry} tab={props.tab} />
        )
      }
    </AnswerArea>
  );
}

function TabBody({ context, form, onRetry, tab }: TabBodyProps): ReactNode {
  const read = readers[tab];
  if (read == null) {
    return <EditHistory onRetry={onRetry} personId={context.person.id} />;
  }
  return (
    <>
      <SuggestionNote suggestion={context.suggestion} />
      <EditForm
        context={context}
        onSubmit={() => {
          send(form, context, read).catch(ignoreFailure);
        }}
        reference={form.reference}
        tab={tab}
      />
    </>
  );
}

function contextOf(personId: string, suggestion: FamilySuggestion | null): EditContext | null {
  const person = findPerson(personId);
  return person == null ? null : { person, suggestion };
}

function footOf(form: FormWindow, { hasForm, hasHistory, newSuggestion }: FootParts): ReactNode {
  const hasFoot = hasForm ? !hasHistory : newSuggestion != null;
  return hasFoot ? <EditFoot form={form} hasForm={hasForm} newSuggestion={newSuggestion} /> : null;
}

function goBack(form: FormWindow, { id }: FamilySuggestion): void {
  form.leaveForm(() => {
    closeWindow(WindowName.EDIT);
    pageAction('openSuggestions')(id);
  });
}

function newSuggestionOf(suggestion: FamilySuggestion | null): FamilySuggestion | null {
  const isApproved = suggestion?.status === SuggestionStatus.APPROVED;
  return isApproved ? null : suggestion;
}

function openTab(form: FormWindow, tab: EditTab): void {
  const pressed = document.activeElement;
  if (tab === editStore.current().tab) {
    return;
  }
  form.leaveForm(() => {
    chooseEditTab(tab);
    if (pressed instanceof HTMLElement) {
      pressed.focus();
    }
  });
}

async function send(form: FormWindow, context: EditContext, read: FormReader): Promise<void> {
  const { person, suggestion } = context;
  const written = form.written();
  const { change, field, problem } = read(written, context, new Date());
  if (change == null) {
    form.showProblem(problem, field);
    return;
  }
  const closedHypothesis = isMarkedIn(written, HYPOTHESIS_FIELD)
    ? suggestedHypothesis(suggestion)
    : null;
  const saved = {
    closedHypothesis,
    note: textIn(written, MESSAGE_FIELD),
    suggestionId: suggestion?.id ?? '',
  };
  if (await form.save(() => saveEdit(change, saved), treeChangesTexts.saving)) {
    pageAction('openPerson')(subjectOf(change) ?? person.id);
  }
}

type EditBodyProps = {
  access: EditorAccess['access'];
  context: EditContext | null;
  form: FormWindow;
  onRetry: () => void;
  suggestion: FamilySuggestion | null;
  tab: EditTab;
};

type EditWindowProps = {
  access: EditorAccess['access'];
  personId: string;
  suggestion: FamilySuggestion | null;
};

type FootParts = { hasForm: boolean; hasHistory: boolean; newSuggestion: FamilySuggestion | null };

type FormReader = (written: WrittenForm, context: EditContext, today: Date) => FormAnswer;

type TabBodyProps = { context: EditContext; form: FormWindow; onRetry: () => void; tab: EditTab };
