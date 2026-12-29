import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { SentFile } from '#source/client/suggestions/suggestions-client';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { uploadFile } from '#source/client/forms/file-upload';
import { fileFrom } from '#source/client/suggestions/suggestions-client';
import { apiTexts } from '#source/client/texts/api-texts';
import { parsedJson, valueAt } from '#source/infrastructure/json-values';
import { RESEARCH_PATH, wireFields } from '#source/infrastructure/wire-format';

export async function loadResearch(): Promise<LoadedResearch> {
  const { body, failure } = await callApi(RESEARCH_PATH);
  const finds = listAt(body, 'finds').map((entry) => findFrom(entry));
  const branches = listAt(body, 'branches').map((entry) => branchFrom(entry, finds));
  return { branches, failure };
}

export function momentOf(text: string): number {
  return instantOrNull(text)?.getTime() ?? 0;
}

export async function sendFind(
  branchId: string,
  files: ReadonlyArray<File>,
  message: string,
): Promise<string | null> {
  try {
    const sentFiles: unknown[] = [];
    for (const file of files) {
      const { refusal, sentFile } = await uploadFile(file);
      if (refusal != null) {
        const failure = textAt(parsedJson(await refusal.text()), wireFields.failure);
        return failure || apiTexts.failure;
      }
      sentFiles.push(sentFile);
    }
    const fields = { [wireFields.files]: sentFiles, [wireFields.message]: message };
    const { failure } = await callApi(`${RESEARCH_PATH}/${branchId}`, jsonOptions('POST', fields));
    return failure;
  } catch {
    return apiTexts.failure;
  }
}

function branchFrom(entry: unknown, finds: ReadonlyArray<ResearchFind>): ResearchBranch {
  const id = textAt(entry, 'id');
  const addedAt = momentOf(textAt(entry, 'addedAt'));
  return {
    checkedAt: momentOf(textAt(entry, 'checkedAt')),
    consulted: textAt(entry, 'consulted'),
    finds: finds.filter(
      ({ branchId, createdAt }) => branchId === id && momentOf(createdAt) > addedAt,
    ),
    id,
    isWaiting: valueAt(entry, 'isWaiting') === true,
    known: textAt(entry, 'known'),
    missing: textAt(entry, 'missing'),
    name: textAt(entry, 'name'),
    names: textAt(entry, 'names'),
    personId: textAt(entry, 'personId'),
    probable: textAt(entry, 'probable'),
    proven: textAt(entry, 'proven'),
    reason: textAt(entry, 'reason'),
    record: textAt(entry, 'record'),
    where: textAt(entry, 'where'),
  };
}

function findFrom(entry: unknown): ResearchFind {
  return {
    branchId: textAt(entry, 'branchId'),
    createdAt: textAt(entry, 'createdAt'),
    files: listAt(entry, wireFields.files).map((file) => fileFrom(file)),
    message: textAt(entry, wireFields.message),
  };
}

type LoadedResearch = { branches: ReadonlyArray<ResearchBranch>; failure: string | null };

export type ResearchBranch = {
  checkedAt: number;
  consulted: string;
  finds: ReadonlyArray<ResearchFind>;
  id: string;
  isWaiting: boolean;
  known: string;
  missing: string;
  name: string;
  names: string;
  personId: string;
  probable: string;
  proven: string;
  reason: string;
  record: string;
  where: string;
};

export type ResearchFind = {
  branchId: string;
  createdAt: string;
  files: ReadonlyArray<SentFile>;
  message: string;
};
