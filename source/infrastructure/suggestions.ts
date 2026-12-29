import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { copy, hypothesisPersonText, messageTooLongText } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { requireRate } from '#source/infrastructure/access';
import { ATTACHMENT_ID_LENGTH, attachmentsFrom } from '#source/infrastructure/attachments';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import {
  actionTexts,
  KeyPrefix,
  RateName,
  SuggestionAction,
  suggestionActionOrNull,
  suggestionKindOrNull,
  SuggestionKind,
  SuggestionStatus,
  wireFields,
} from '#source/infrastructure/wire-format';

const ACTION_LENGTH = 20;
const AUTHOR_LENGTH = 80;
const HYPOTHESIS_ID_LENGTH = 40;
const HYPOTHESIS_TITLE_LENGTH = 300;
const KIND_LENGTH = 30;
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

export async function deleteSuggestion(environment: Environment, id: string): Promise<Response> {
  const { key, suggestion } = await foundSuggestion(environment, id);
  const files = valueAt(suggestion, wireFields.files);
  const keys = [key];
  for (const file of Array.isArray(files) ? (files as ReadonlyArray<unknown>) : []) {
    const attachmentId = cleanText(valueAt(file, wireFields.id), ATTACHMENT_ID_LENGTH);
    keys.push(`${KeyPrefix.ATTACHMENT}${attachmentId}`);
  }
  await Promise.all(keys.map((storedKey) => environment.SUGESTOES.delete(storedKey)));
  return successResponse({ [wireFields.deleted]: id });
}

export async function listSuggestions(environment: Environment): Promise<Response> {
  const stored = await storedSuggestions(environment);
  const suggestions: JsonRecord[] = [];
  for (const { key, suggestion } of stored) {
    suggestions.push({ [wireFields.key]: key, ...suggestion });
  }
  return successResponse({
    [wireFields.suggestions]: suggestions,
    [wireFields.total]: suggestions.length,
  });
}

export async function receiveSuggestion(
  environment: Environment,
  request: Request,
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
    [wireFields.status]: SuggestionStatus.PENDING,
    [wireFields.kind]: kindFrom(body, hypothesis),
    ...hypothesisFields(hypothesis),
  };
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
): Promise<Response> {
  const { key, suggestion } = await foundSuggestion(environment, id);
  const body = await requestBody(request);
  const reviewed = {
    ...suggestion,
    [wireFields.reviewedAt]: new Date().toISOString(),
    [wireFields.status]:
      cleanText(valueAt(body, wireFields.status), STATUS_LENGTH) || SuggestionStatus.REVIEWED,
  };
  await environment.SUGESTOES.put(key, JSON.stringify(reviewed));
  return successResponse({ [wireFields.suggestion]: reviewed });
}

async function foundSuggestion(environment: Environment, id: string): Promise<StoredSuggestion> {
  const suggestions = await storedSuggestions(environment);
  const found = suggestions.find(({ suggestion }) => suggestion[wireFields.id] === id);
  if (found == null) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.suggestionNotFound);
  }
  return found;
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
  switch (suggestionKindOrNull(cleanText(body[wireFields.kind], KIND_LENGTH))) {
    case SuggestionKind.GENERAL:
      return null;
    case SuggestionKind.HYPOTHESIS:
      return hypothesisDetails(body);
    case SuggestionKind.PERSON:
    case null:
      return null;
  }
}

function kindFrom(body: JsonRecord, hypothesis: Hypothesis | null): string {
  return hypothesis == null
    ? cleanText(body[wireFields.kind], KIND_LENGTH) || SuggestionKind.GENERAL
    : SuggestionKind.HYPOTHESIS;
}

function messageFrom(body: JsonRecord, hypothesis: Hypothesis | null): string {
  const defaultMessage = hypothesis == null ? null : defaultMessages[hypothesis.action];
  const message =
    cleanText(body[wireFields.message], MAXIMUM_MESSAGE_LENGTH + 1) || (defaultMessage ?? '');
  if (message.length === 0) {
    throw new RefusalError(
      HttpStatus.BAD_REQUEST,
      hypothesis == null ? copy.text.messageMissing : copy.text.hypothesisDetailsMissing,
    );
  } else if (message.length > MAXIMUM_MESSAGE_LENGTH) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, messageTooLongText(MAXIMUM_MESSAGE_LENGTH));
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

async function storedKeys(
  environment: Environment,
  cursor: string | null = null,
): Promise<ReadonlyArray<string>> {
  const page = await environment.SUGESTOES.list({
    prefix: KeyPrefix.SUGGESTION,
    ...(cursor != null && { cursor }),
  });
  const keys = page.keys.map(({ name }) => name);
  const nextCursor = page.list_complete ? null : (page.cursor ?? null);
  return nextCursor == null ? keys : [keys, await storedKeys(environment, nextCursor)].flat();
}

async function storedSuggestion(environment: Environment, key: string): Promise<StoredRecord> {
  return { key, suggestion: parsedJson(await environment.SUGESTOES.get(key)) };
}

async function storedSuggestions(
  environment: Environment,
): Promise<ReadonlyArray<StoredSuggestion>> {
  const keys = await storedKeys(environment);
  const records = await Promise.all(keys.map((key) => storedSuggestion(environment, key)));
  return records
    .flatMap(({ key, suggestion }) =>
      isRecord(suggestion) && Boolean(suggestion[wireFields.id]) ? [{ key, suggestion }] : [],
    )
    .toSorted((one, other) =>
      String(other.suggestion[wireFields.createdAt]).localeCompare(
        String(one.suggestion[wireFields.createdAt]),
      ),
    );
}

type Hypothesis = { action: SuggestionAction; id: string; title: string };

type StoredRecord = { key: string; suggestion: unknown };

type StoredSuggestion = { key: string; suggestion: JsonRecord };
