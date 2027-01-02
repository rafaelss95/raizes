import type { SentFile } from '#source/client/suggestions/suggestions-client';
import { callApi, jsonOptions, listAt, textAt } from '#source/client/app/api-client';
import { uploadFile } from '#source/client/forms/file-upload';
import { fileFrom } from '#source/client/suggestions/suggestions-client';
import { apiTexts } from '#source/client/texts/api-texts';
import { parsedJson } from '#source/infrastructure/json-values';
import { RESEARCH_PATH, wireFields } from '#source/infrastructure/wire-format';

export async function loadFinds(): Promise<LoadedFinds> {
  const { body, failure } = await callApi(RESEARCH_PATH);
  return { failure, finds: listAt(body, 'finds').map((entry) => findFrom(entry)) };
}

export async function sendFind(
  questionId: string,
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
    const { failure } = await callApi(
      `${RESEARCH_PATH}/${questionId}`,
      jsonOptions('POST', fields),
    );
    return failure;
  } catch {
    return apiTexts.failure;
  }
}

function findFrom(entry: unknown): Find {
  return {
    createdAt: textAt(entry, 'createdAt'),
    files: listAt(entry, wireFields.files).map((file) => fileFrom(file)),
    message: textAt(entry, wireFields.message),
    questionId: textAt(entry, 'branchId'),
  };
}

export type Find = {
  createdAt: string;
  files: ReadonlyArray<SentFile>;
  message: string;
  questionId: string;
};

type LoadedFinds = { failure: string | null; finds: ReadonlyArray<Find> };
