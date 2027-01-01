import type { TextPart } from '#source/client/family/document-text';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { canCorrectDocument } from '#source/client/access/edit-right';
import { openWindows, registerWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction, registerPageActions } from '#source/client/app/page-actions';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { closeSelects } from '#source/client/controls/select-menu';
import { changedPart } from '#source/client/corrections/changed-part';
import {
  correctionBodyHtml,
  correctionFootHtml,
  correctionHeadHtml,
  markedHtml,
} from '#source/client/corrections/correction-markup';
import { startDismissal } from '#source/client/dialogs/dialog-dismissal';
import { rememberFormValues } from '#source/client/dialogs/discard-confirmation';
import { closeSheet, isSheetOpen, listenToSheet, showSheet } from '#source/client/dialogs/sheet';
import { documentText, hasSameLines, textPartOrNull } from '#source/client/family/document-text';
import { family } from '#source/client/family/family-store';
import { showFormError, showFormStatus } from '#source/client/forms/form-status';
import { chosenSenderName, focusSenderName, setUpSender } from '#source/client/forms/sender';
import { postSuggestion, submitForm } from '#source/client/forms/submission';
import { elementOf } from '#source/client/page/dom';
import {
  correctionSubject,
  correctionTexts,
  lineRulesOf,
} from '#source/client/texts/correction-texts';
import { formCopy } from '#source/client/texts/forms-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { builtFamily } from '#source/client/tree-changes/changes-store';
import { saveTreeChange } from '#source/client/tree-changes/edit-dialog';
import { closeFormSheet } from '#source/client/tree-changes/editor-window';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

const FORM = 'correction';
const sheet = { element: 'correction-modal', name: WindowName.CORRECTION };
const screen: CorrectionScreen = { corrected: null, isBusy: false, suggestion: null };

export function startCorrection(): void {
  registerPageActions({ openCorrection });
  registerWindow(sheet.name, { close: closeWithQuestion, open: openCorrection });
  const modal = elementOf(sheet.element, HTMLElement);
  startDismissal(modal, closeWithQuestion);
  listenToSheet(sheet, null, send);
  modal.addEventListener('input', showDifference);
}

function builtText({ documentId, part }: Corrected): string {
  const builtDocument =
    documentIn(builtFamily().documents, documentId) ?? documentIn(family().documents, documentId);
  return builtDocument == null ? '' : documentText(builtDocument, part).trim();
}

function close(): void {
  closeSelects();
  closeSheet(sheet);
}

function closeWithQuestion(): void {
  closeFormSheet(sheet, FORM);
}

function documentIn(documents: ReadonlyArray<FamilyDocument>, id: string): FamilyDocument | null {
  return documents.find((familyDocument) => familyDocument.id === id) ?? null;
}

function messageField(): HTMLTextAreaElement {
  return elementOf('correction-message', HTMLTextAreaElement);
}

function noteText(): string {
  return screen.suggestion?.hasSender === true
    ? elementOf('correction-note', HTMLTextAreaElement).value.trim()
    : '';
}

function openCorrection(value: string, suggestion: FamilySuggestion | null = null): void {
  const [documentId = '', partText = ''] = value.split(VALUE_SEPARATOR);
  const part = textPartOrNull(partText);
  const familyDocument = documentIn(family().documents, documentId);
  if (part == null || familyDocument == null) {
    return;
  }
  const current = documentText(familyDocument, part);
  const { title } = familyDocument;
  const isDirect = canCorrectDocument(familyDocument);
  Object.assign(screen, { corrected: { current, documentId, isDirect, part, title }, suggestion });
  elementOf('correction-head', HTMLElement).innerHTML = correctionHeadHtml(part);
  elementOf('correction-body', HTMLElement).innerHTML = correctionBodyHtml({
    current,
    isAdministrator: isDirect,
    part,
    suggestion,
    text: suggestion?.message ?? current,
    title,
  });
  elementOf('correction-foot', HTMLElement).innerHTML = correctionFootHtml(
    isDirect,
    suggestion != null,
  );
  showSheet(sheet, value);
  if (!isDirect) {
    setUpSender(FORM);
  }
  rememberFormValues(FORM);
}

function problemWith({ current, isDirect, part }: Corrected, text: string): string | null {
  if (text.length === 0) {
    return correctionTexts.textMissing;
  } else if (text === current.trim()) {
    return correctionTexts.textUnchanged;
  }
  const rules = lineRulesOf(part);
  return rules != null && isDirect && !hasSameLines(current.trim(), text) ? rules.changed : null;
}

async function save(corrected: Corrected, text: string): Promise<void> {
  if (screen.isBusy) {
    return;
  }
  const { documentId, part, title } = corrected;
  screen.isBusy = true;
  showFormStatus(FORM, formCopy.saving);
  const failure = await saveTreeChange(
    { base: builtText(corrected), documentId, kind: ChangeKind.TEXT, part, text, title },
    { note: noteText(), suggestionId: screen.suggestion?.id ?? '' },
  );
  screen.isBusy = false;
  if (failure == null) {
    close();
    showCorrected(documentId);
  } else {
    showFormError(FORM, failure);
  }
}

async function send(): Promise<void> {
  const { corrected } = screen;
  const text = messageField().value.trim();
  const problem = corrected == null ? null : problemWith(corrected, text);
  if (corrected == null || problem != null) {
    showFormError(FORM, problem ?? '');
    return;
  }
  await (corrected.isDirect ? save(corrected, text) : suggest(corrected, text));
}

function showCorrected(documentId: string): void {
  if (openWindows().has(WindowName.DOCUMENT)) {
    pageAction('openDocument')(documentId);
  } else if (screen.suggestion != null) {
    pageAction('openSuggestions')();
  }
}

function showDifference(): void {
  const current = screen.corrected?.current ?? '';
  const shown = document.querySelector('[data-element="correction-current"]');
  if (shown != null) {
    shown.innerHTML = markedHtml(changedPart(current, messageField().value));
  }
}

async function suggest({ documentId, part, title }: Corrected, text: string): Promise<void> {
  const author = chosenSenderName(FORM);
  if (author.length === 0) {
    showFormError(FORM, formCopy.nameMissing);
    focusSenderName(FORM);
    return;
  }
  await submitForm({
    author,
    form: FORM,
    onSent: (hasNewDraft) => {
      if (!hasNewDraft && isSheetOpen(sheet)) {
        close();
      }
      pageAction('showToast')(correctionTexts.sent);
    },
    send: () =>
      postSuggestion({
        [wireFields.author]: author,
        [wireFields.documentId]: documentId,
        [wireFields.documentPart]: part,
        [wireFields.kind]: SuggestionKind.DOCUMENT,
        [wireFields.message]: text,
        [wireFields.personName]: correctionSubject(part, title),
      }),
  });
}

type Corrected = {
  current: string;
  documentId: string;
  isDirect: boolean;
  part: TextPart;
  title: string;
};

type CorrectionScreen = {
  corrected: Corrected | null;
  isBusy: boolean;
  suggestion: FamilySuggestion | null;
};
