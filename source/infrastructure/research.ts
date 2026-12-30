import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import researchText from '#data/research-panel.txt';
import { copy, messageTooLongText } from '#source/copy';
import { RefusalError } from '#source/errors/refusal-error';
import { attachmentsFrom } from '#source/infrastructure/attachments';
import { HttpStatus } from '#source/infrastructure/http-status';
import { cleanText, isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';
import { successResponse } from '#source/infrastructure/responses';
import { sentBody } from '#source/infrastructure/sent-body';
import { storedKeys } from '#source/infrastructure/stored-keys';
import { KeyPrefix, wireFields } from '#source/infrastructure/wire-format';

const MAXIMUM_FIND_LENGTH = 500;

export async function listResearch(environment: Environment): Promise<Response> {
  const keys = await storedKeys(environment, KeyPrefix.RESEARCH_FIND);
  const texts = await Promise.all(keys.map(({ name }) => environment.SUGESTOES.get(name)));
  const finds = texts.flatMap((text) => {
    const find = parsedJson(text);
    return isRecord(find) ? [find] : [];
  });
  return successResponse({ branches: researchBranches(), finds });
}

export async function receiveFind(
  environment: Environment,
  request: Request,
  branchId: string,
  email: string,
): Promise<Response> {
  if (!researchBranches().some((branch) => valueAt(branch, 'id') === branchId)) {
    throw new RefusalError(HttpStatus.NOT_FOUND, copy.text.researchBranchNotFound);
  }
  const body = await sentBody(request);
  const files = attachmentsFrom(valueAt(body, wireFields.files));
  const message = cleanText(valueAt(body, wireFields.message), MAXIMUM_FIND_LENGTH + 1);
  if (files.length === 0 && message.length === 0) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, copy.text.researchFindMissing);
  } else if (message.length > MAXIMUM_FIND_LENGTH) {
    throw new RefusalError(HttpStatus.BAD_REQUEST, messageTooLongText(MAXIMUM_FIND_LENGTH));
  }
  const createdAt = new Date().toISOString();
  const find: JsonRecord = {
    branchId,
    createdAt,
    email,
    [wireFields.files]: files,
    [wireFields.message]: message,
  };
  await environment.SUGESTOES.put(
    `${KeyPrefix.RESEARCH_FIND}${branchId}:${createdAt}:${crypto.randomUUID()}`,
    JSON.stringify(find),
  );
  return successResponse({ find });
}

function researchBranches(): ReadonlyArray<unknown> {
  const branches = valueAt(parsedJson(researchText), 'branches');
  return Array.isArray(branches) ? (branches as ReadonlyArray<unknown>) : [];
}
