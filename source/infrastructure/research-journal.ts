import type { Environment } from '#source/infrastructure/cloudflare';
import type { JsonRecord } from '#source/infrastructure/json-values';
import { SearchOutcome } from '#source/client/family/family-types';
import { builtText, INQUIRIES_FILE, SEARCHES_FILE } from '#source/infrastructure/access-rules';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';
import { isOwner } from '#source/infrastructure/owners';
import { successResponse } from '#source/infrastructure/responses';

export async function showResearchJournal(
  environment: Environment,
  email: string,
): Promise<Response> {
  const [inquiries, searches] = await Promise.all(
    [INQUIRIES_FILE, SEARCHES_FILE].map((file) => recordsIn(environment, file)),
  );
  return successResponse(
    isOwner(environment, email)
      ? { inquiries, searches }
      : {
          inquiries: inquiries?.map((inquiry) => Object.assign(inquiry, { contacts: [] })),
          searches: searches?.filter(({ outcome }) => outcome !== SearchOutcome.ASKED),
        },
  );
}

async function recordsIn(
  environment: Environment,
  file: string,
): Promise<ReadonlyArray<JsonRecord>> {
  const list = parsedJson(await builtText(environment, file));
  return (Array.isArray(list) ? (list as ReadonlyArray<unknown>) : []).filter((entry) =>
    isRecord(entry),
  );
}
