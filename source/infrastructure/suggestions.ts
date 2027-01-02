import type { Administrator } from '#source/infrastructure/administrators';
import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { textPartOrNull } from '#source/client/family/document-text';
import { copy, hypothesisPersonText, messageTooLongText } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import { isOwnerProfile } from '#source/infrastructure/access-profile';
import { reachesSuggestion } from '#source/infrastructure/administrators';
import { attachmentIdsOf, attachmentsFrom } from '#source/infrastructure/attachments';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, isRecord, valueAt } from '#source/infrastructure/json-values';
import { noteFrom } from '#source/infrastructure/own-suggestions';
import { recollectionIdOrNull } from '#source/infrastructure/recollections';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import {
  foundSuggestion,
  isSentBy,
  storedSuggestions,
  withEvents,
} from '#source/infrastructure/stored-suggestions';
import {
  deleteSuggestionEvents,
  storeSuggestionEvent,
} from '#source/infrastructure/suggestion-events';
import {
  KeyPrefix,
  RateName,
  SuggestionAction,
  suggestionActionOrNull,
  SuggestionEventKind,
  suggestionKindOrNull,
  SuggestionKind,
  SuggestionStatus,
  suggestionStatusOrNull,
  wireFields,
} from '#source/infrastructure/wire-format';

const actionTexts = {
  [SuggestionAction.ADJUST]: copy.text.actionAdjust,
  [SuggestionAction.APPROVE]: copy.text.actionApprove,
  [SuggestionAction.DISCARD]: copy.text.actionDiscard,
} satisfies Record<SuggestionAction, string>;
const ACTION_LENGTH = 20;
const AUTHOR_LENGTH = 80;
const DOCUMENT_ID_LENGTH = 80;
const HYPOTHESIS_ID_LENGTH = 40;
const HYPOTHESIS_TITLE_LENGTH = 300;
const KIND_LENGTH = 30;
const MAXIMUM_DOCUMENT_TEXT_LENGTH = 6000;
const MAXIMUM_MESSAGE_LENGTH = 2000;
const MAXIMUM_SUGGESTION_COUNT = 10;
const PERSON_ID_LENGTH = 60;
const PERSON_NAME_LENGTH = 120;
const STATUS_LENGTH = 20;
const SUGGESTION_ID_LENGTH = 8;
const defaultMessages = {
  [SuggestionAction.ADJUST]: null,
  [SuggestionAction.APPROVE]: copy.text.actionApprove,
  [SuggestionAction.DISCARD]: null,
} satisfies Record<SuggestionAction, string | null>;

export async function deleteSuggestion(
  environment: Environment,
  id: string,
  administrator: Administrator,
): Promise<Response> {
  if (!isOwnerProfile(administrator.profile)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.ownerOnly);
  }
  const { key, suggestion } = await foundSuggestion(environment, id);
  const stored = await storedSuggestions(environment);
  const usedElsewhere = new Set(
    stored.flatMap((other) => (other.key === key ? [] : attachmentIdsOf(other.suggestion))),
  );
  const attachmentKeys = attachmentIdsOf(suggestion).flatMap((attachmentId) =>
    usedElsewhere.has(attachmentId) ? [] : [`${KeyPrefix.ATTACHMENT}${attachmentId}`],
  );
  await Promise.all(
    [key, ...attachmentKeys].map((storedKey) => environment.SUGESTOES.delete(storedKey)),
  );
  await deleteSuggestionEvents(environment, id);
  return successResponse({ [wireFields.deleted]: id });
}

export async function listSuggestions(
  environment: Environment,
  administrator: Administrator,
): Promise<Response> {
  const stored = await storedSuggestions(environment);
  const suggestions: JsonRecord[] = [];
  for (const entry of stored) {
    if (!reachesSuggestion(administrator, entry)) {
      continue;
    }
    suggestions.push({
      [wireFields.isOwn]: isSentBy(entry, administrator.email),
      [wireFields.key]: entry.key,
      ...withEvents(entry),
    });
  }
  return successResponse({
    [wireFields.suggestions]: suggestions,
    [wireFields.total]: suggestions.length,
  });
}

export async function receiveSuggestion(
  environment: Environment,
  request: Request,
  email: string,
): Promise<Response> {
  const body = await requestBody(request);
  if (!isRecord(body)) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  const hypothesis = hypothesisFrom(body);
  const message = messageFrom(body, hypothesis);
  await requireRate(environment, request, RateName.SUGGESTION, MAXIMUM_SUGGESTION_COUNT);
  const createdAt = new Date().toISOString();
  const id = crypto.randomUUID().slice(0, SUGGESTION_ID_LENGTH);
  const suggestion = {
    [wireFields.files]: attachmentsFrom(body[wireFields.files]),
    [wireFields.author]:
      cleanText(body[wireFields.author], AUTHOR_LENGTH) || copy.text.defaultAuthor,
    [wireFields.createdAt]: createdAt,
    [wireFields.id]: id,
    [wireFields.message]: message,
    [wireFields.personId]: cleanText(body[wireFields.personId], PERSON_ID_LENGTH),
    [wireFields.personName]: personNameFrom(body, hypothesis),
    [wireFields.senderEmail]: email,
    [wireFields.status]: SuggestionStatus.PENDING,
    [wireFields.kind]: kindFrom(body, hypothesis),
    ...hypothesisFields(hypothesis),
    ...documentFields(body),
    ...recollectionFields(body),
  };
  await deleteSameAnswer(environment, suggestion);
  await environment.SUGESTOES.put(
    `${KeyPrefix.SUGGESTION}${createdAt}:${id}`,
    JSON.stringify(suggestion),
  );
  return successResponse({ [wireFields.id]: id });
}

export async function reviewSuggestion(
  environment: Environment,
  request: Request,
  id: string,
  administrator: Administrator,
): Promise<Response> {
  const { email } = administrator;
  const body = await sentBody(request);
  const status = suggestionStatusOrNull(cleanText(valueAt(body, wireFields.status), STATUS_LENGTH));
  const kind = status == null ? null : eventKindOrNull(status);
  const message = noteFrom(body);
  if (kind == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  } else if (kind === SuggestionEventKind.QUESTION && message.length === 0) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.questionMissing);
  }
  const stored = await foundSuggestion(environment, id);
  if (!reachesSuggestion(administrator, stored)) {
    throw new RefusalError(HttpStatus.FORBIDDEN, copy.access.otherBranch);
  }
  const event = await storeSuggestionEvent(
    environment,
    { email, kind, message, suggestionId: id },
    stored.events,
  );
  const events = [...stored.events, event];
  return successResponse({ [wireFields.suggestion]: withEvents({ ...stored, events }) });
}

async function deleteSameAnswer(environment: Environment, suggestion: JsonRecord): Promise<void> {
  if (suggestion[wireFields.recollectionId] == null) {
    return;
  }
  const sameFields = [wireFields.recollectionId, wireFields.senderEmail, wireFields.message];
  const stored = await storedSuggestions(environment);
  const same = stored.filter(
    (other) =>
      other.events.length === 0 &&
      sameFields.every((field) => other.suggestion[field] === suggestion[field]),
  );
  await Promise.all(same.map(({ key }) => environment.SUGESTOES.delete(key)));
}

function documentFields(body: JsonRecord): JsonRecord {
  if (!isAboutDocument(body)) {
    return {};
  }
  const documentId = cleanText(body[wireFields.documentId], DOCUMENT_ID_LENGTH);
  const part = textPartOrNull(body[wireFields.documentPart]);
  if (part == null || documentId.length === 0) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.invalidSubmission);
  }
  return { [wireFields.documentId]: documentId, [wireFields.documentPart]: part };
}

function eventKindOrNull(status: SuggestionStatus): SuggestionEventKind | null {
  switch (status) {
    case SuggestionStatus.ADDED:
      return SuggestionEventKind.ADDED;
    case SuggestionStatus.APPROVED:
      return SuggestionEventKind.APPROVED;
    case SuggestionStatus.PENDING:
      return SuggestionEventKind.REOPENED;
    case SuggestionStatus.REFUSED:
      return SuggestionEventKind.REFUSED;
    case SuggestionStatus.REVIEWED:
      return null;
    case SuggestionStatus.WAITING:
      return SuggestionEventKind.QUESTION;
  }
}

function hypothesisDetails(body: JsonRecord): Hypothesis {
  const action = suggestionActionOrNull(cleanText(body[wireFields.action], ACTION_LENGTH));
  const title = cleanText(body[wireFields.hypothesisTitle], HYPOTHESIS_TITLE_LENGTH);
  if (action == null) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.chooseHypothesisAction);
  }
  if (title.length === 0) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.hypothesisNotIdentified);
  }
  return { action, id: cleanText(body[wireFields.hypothesisId], HYPOTHESIS_ID_LENGTH), title };
}

function hypothesisFields(hypothesis: Hypothesis | null): JsonRecord {
  return hypothesis == null
    ? {}
    : {
        [wireFields.action]: hypothesis.action,
        [wireFields.actionText]: actionTexts[hypothesis.action],
        [wireFields.hypothesisId]: hypothesis.id,
        [wireFields.hypothesisTitle]: hypothesis.title,
      };
}

function hypothesisFrom(body: JsonRecord): Hypothesis | null {
  switch (suggestionKindOf(body)) {
    case SuggestionKind.DOCUMENT:
    case SuggestionKind.GENERAL:
      return null;
    case SuggestionKind.HYPOTHESIS:
      return hypothesisDetails(body);
    case SuggestionKind.PERSON:
    case null:
      return null;
  }
}

function isAboutDocument(body: JsonRecord): boolean {
  return suggestionKindOf(body) === SuggestionKind.DOCUMENT;
}

function kindFrom(body: JsonRecord, hypothesis: Hypothesis | null): string {
  return hypothesis == null
    ? cleanText(body[wireFields.kind], KIND_LENGTH) || SuggestionKind.GENERAL
    : SuggestionKind.HYPOTHESIS;
}

function messageFrom(body: JsonRecord, hypothesis: Hypothesis | null): string {
  const defaultMessage = hypothesis == null ? null : defaultMessages[hypothesis.action];
  const maximumLength = isAboutDocument(body)
    ? MAXIMUM_DOCUMENT_TEXT_LENGTH
    : MAXIMUM_MESSAGE_LENGTH;
  const message = cleanText(body[wireFields.message], maximumLength + 1) || (defaultMessage ?? '');
  if (message.length === 0) {
    throw new RefusalError(
      HttpStatus.BAD_REQUEST,
      hypothesis == null ? copy.text.messageMissing : copy.text.hypothesisDetailsMissing,
    );
  } else if (message.length > maximumLength) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, messageTooLongText(maximumLength));
  }
  return message;
}

function personNameFrom(body: JsonRecord, hypothesis: Hypothesis | null): string {
  return hypothesis == null
    ? cleanText(body[wireFields.personName], PERSON_NAME_LENGTH) || copy.text.defaultPerson
    : hypothesisPersonText(hypothesis.title);
}

async function requestBody(request: Request): Promise<unknown> {
  try {
    return (await request.json()) as unknown;
  } catch {
    return null;
  }
}

function recollectionFields(body: JsonRecord): JsonRecord {
  const id = recollectionIdOrNull(body[wireFields.recollectionId]);
  return id == null ? {} : { [wireFields.recollectionId]: id };
}

function suggestionKindOf(body: JsonRecord): SuggestionKind | null {
  return suggestionKindOrNull(cleanText(body[wireFields.kind], KIND_LENGTH));
}

type Hypothesis = { action: SuggestionAction; id: string; title: string };
