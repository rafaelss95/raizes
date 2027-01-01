import type { TextPart } from '#source/client/family/document-text';
import type { SuggestionAction, SuggestionEventKind } from '#source/infrastructure/wire-format';
import { callApi, jsonOptions, listAt, textAt, textOrNull } from '#source/client/app/api-client';
import { textPartOrNull } from '#source/client/family/document-text';
import { apiTexts } from '#source/client/texts/api-texts';
import { numberOf, valueAt } from '#source/infrastructure/json-values';
import {
  OWN_SUGGESTIONS_PATH,
  suggestionActionOrNull,
  suggestionEventKindOrNull,
  SuggestionKind,
  suggestionKindOrNull,
  SUGGESTIONS_PATH,
  SuggestionStatus,
  suggestionStatusOrNull,
  wireFields,
} from '#source/infrastructure/wire-format';

export function answerSuggestion(
  id: string,
  status: SuggestionStatus,
  message: string,
): Promise<ChangedSuggestion> {
  const fields = { [wireFields.message]: message, [wireFields.status]: status };
  return changedSuggestion(`${SUGGESTIONS_PATH}/${id}`, jsonOptions('PATCH', fields));
}

export async function loadSuggestions(isReviewer: boolean): Promise<LoadedSuggestions> {
  const { body, failure } = await callApi(isReviewer ? SUGGESTIONS_PATH : OWN_SUGGESTIONS_PATH);
  const listed = listAt(body, wireFields.suggestions);
  return { failure, suggestions: listed.map((entry) => suggestionFrom(entry)) };
}

export function replyToSuggestion(id: string, message: string): Promise<ChangedSuggestion> {
  const options = jsonOptions('POST', { [wireFields.message]: message });
  return changedSuggestion(`${OWN_SUGGESTIONS_PATH}/${id}`, options);
}

async function changedSuggestion(path: string, options: RequestInit): Promise<ChangedSuggestion> {
  const { body, failure } = await callApi(path, options);
  const suggestion = suggestionFrom(valueAt(body, wireFields.suggestion));
  return suggestion.id.length === 0
    ? { failure: failure ?? apiTexts.failure, suggestion: null }
    : { failure: null, suggestion };
}

function eventsFrom(entry: unknown): ReadonlyArray<ShownEvent> {
  const kind = suggestionEventKindOrNull(textAt(entry, 'kind'));
  return kind == null
    ? []
    : [
        {
          createdAt: textAt(entry, 'createdAt'),
          id: textAt(entry, 'id'),
          kind,
          message: textAt(entry, 'message'),
        },
      ];
}

export function fileFrom(entry: unknown): SentFile {
  return {
    byteCount: numberOf(valueAt(entry, wireFields.size)),
    id: textAt(entry, wireFields.id),
    kind: textAt(entry, wireFields.kind),
    name: textAt(entry, wireFields.name),
  };
}

function suggestionFrom(entry: unknown): FamilySuggestion {
  return {
    action: suggestionActionOrNull(textAt(entry, wireFields.action)),
    actionText: textOrNull(valueAt(entry, wireFields.actionText)),
    authorName: textAt(entry, wireFields.author),
    createdAt: textAt(entry, wireFields.createdAt),
    documentId: textAt(entry, wireFields.documentId),
    documentPart: textPartOrNull(valueAt(entry, wireFields.documentPart)),
    events: listAt(entry, wireFields.events).flatMap((event) => eventsFrom(event)),
    files: listAt(entry, wireFields.files).map((file) => fileFrom(file)),
    hasSender: textAt(entry, wireFields.senderEmail).length > 0,
    hypothesisId: textAt(entry, wireFields.hypothesisId),
    id: textAt(entry, wireFields.id),
    isOwn: valueAt(entry, wireFields.isOwn) === true,
    kind: suggestionKindOrNull(textAt(entry, wireFields.kind)) ?? SuggestionKind.GENERAL,
    message: textAt(entry, wireFields.message),
    personId: textAt(entry, wireFields.personId),
    recollectionId: textAt(entry, wireFields.recollectionId),
    status: suggestionStatusOrNull(textAt(entry, wireFields.status)) ?? SuggestionStatus.PENDING,
    subject: textAt(entry, wireFields.personName),
  };
}

type ChangedSuggestion = { failure: string | null; suggestion: FamilySuggestion | null };

export type FamilySuggestion = {
  action: SuggestionAction | null;
  actionText: string | null;
  authorName: string;
  createdAt: string;
  documentId: string;
  documentPart: TextPart | null;
  events: ReadonlyArray<ShownEvent>;
  files: ReadonlyArray<SentFile>;
  hasSender: boolean;
  hypothesisId: string;
  id: string;
  isOwn: boolean;
  kind: SuggestionKind;
  message: string;
  personId: string;
  recollectionId: string;
  status: SuggestionStatus;
  subject: string;
};

type LoadedSuggestions = { failure: string | null; suggestions: ReadonlyArray<FamilySuggestion> };

export type SentFile = { byteCount: number; id: string; kind: string; name: string };

export type ShownEvent = {
  createdAt: string;
  id: string;
  kind: SuggestionEventKind;
  message: string;
};
