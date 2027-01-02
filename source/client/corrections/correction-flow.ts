import type { TextPart } from '#source/client/family/document-text';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { canCorrectDocument } from '#source/client/access/edit-right';
import { openWindows, showWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { documentText, hasSameLines, textPartOrNull } from '#source/client/family/document-text';
import { family } from '#source/client/family/family-store';
import { postSuggestion, sentAs } from '#source/client/forms/submission';
import {
  correctionSubject,
  correctionTexts,
  lineRulesOf,
} from '#source/client/texts/correction-texts';
import { ChangeKind } from '#source/client/tree-changes/change-types';
import { builtFamily } from '#source/client/tree-changes/changes-store';
import { saveTreeChange } from '#source/client/tree-changes/save-change';
import { SuggestionKind, wireFields } from '#source/infrastructure/wire-format';

export const correctionStore = new Store<CorrectionState>({ openNumber: 0, suggestion: null });
const waiting: WaitingSuggestion = { suggestion: null };

export function beginCorrection(value: string): string {
  const { suggestion } = waiting;
  waiting.suggestion = null;
  correctionStore.change({ openNumber: correctionStore.current().openNumber + 1, suggestion });
  return value;
}

export function correctedText(value: string): OpenedText | null {
  const [documentId = '', partText = ''] = value.split(VALUE_SEPARATOR);
  const part = textPartOrNull(partText);
  const familyDocument = documentIn(family().documents, documentId);
  if (part == null || familyDocument == null) {
    return null;
  }
  return {
    current: documentText(familyDocument, part),
    documentId,
    part,
    title: familyDocument.title,
  };
}

export function isDirectCorrection(documentId: string): boolean {
  const familyDocument = documentIn(family().documents, documentId);
  return familyDocument != null && canCorrectDocument(familyDocument);
}

export function openCorrection(value: string, suggestion: FamilySuggestion | null = null): void {
  waiting.suggestion = suggestion;
  showWindow(WindowName.CORRECTION, value);
  waiting.suggestion = null;
}

export function problemWith({ current, isDirect, part }: Corrected, text: string): string | null {
  if (text.length === 0) {
    return correctionTexts.textMissing;
  } else if (text === current.trim()) {
    return correctionTexts.textUnchanged;
  }
  const rules = lineRulesOf(part);
  return rules != null && isDirect && !hasSameLines(current.trim(), text) ? rules.changed : null;
}

export function saveCorrection(
  corrected: Corrected,
  saved: SavedCorrection,
): Promise<string | null> {
  const { documentId, part, title } = corrected;
  const { note, suggestionId, text } = saved;
  const base = builtText(corrected);
  return saveTreeChange(
    { base, documentId, kind: ChangeKind.TEXT, part, text, title },
    { note, suggestionId },
  );
}

export async function sendCorrection(
  { documentId, part, title }: Corrected,
  { author, text }: SentCorrection,
): Promise<string | null> {
  const failure = await sentAs(author, () =>
    postSuggestion({
      [wireFields.author]: author,
      [wireFields.documentId]: documentId,
      [wireFields.documentPart]: part,
      [wireFields.kind]: SuggestionKind.DOCUMENT,
      [wireFields.message]: text,
      [wireFields.personName]: correctionSubject(part, title),
    }),
  );
  if (failure == null) {
    pageAction('showToast')(correctionTexts.sent);
  }
  return failure;
}

export function showCorrected(documentId: string, suggestion: FamilySuggestion | null): void {
  if (openWindows().has(WindowName.DOCUMENT)) {
    pageAction('openDocument')(documentId);
  } else if (suggestion != null) {
    pageAction('openSuggestions')();
  }
}

function builtText({ documentId, part }: Corrected): string {
  const builtDocument =
    documentIn(builtFamily().documents, documentId) ?? documentIn(family().documents, documentId);
  return builtDocument == null ? '' : documentText(builtDocument, part).trim();
}

function documentIn(documents: ReadonlyArray<FamilyDocument>, id: string): FamilyDocument | null {
  return documents.find((familyDocument) => familyDocument.id === id) ?? null;
}

export type Corrected = CorrectionRight & OpenedText;

type CorrectionRight = { isDirect: boolean };

type CorrectionState = { openNumber: number; suggestion: FamilySuggestion | null };

export type OpenedText = { current: string; documentId: string; part: TextPart; title: string };

type SavedCorrection = { note: string; suggestionId: string; text: string };

type SentCorrection = { author: string; text: string };

type WaitingSuggestion = { suggestion: FamilySuggestion | null };
