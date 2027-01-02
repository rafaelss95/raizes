import type { Recollection } from '#source/client/recollections/recollections';
import { callApi, jsonOptions } from '#source/client/app/api-client';
import { subjectFor } from '#source/client/recollections/recollection-words';
import { SuggestionKind, SUGGESTIONS_PATH, wireFields } from '#source/infrastructure/wire-format';

export async function sendAnswers(
  recollection: Recollection,
  author: string,
  answers: ReadonlyArray<string>,
): Promise<string | null> {
  const [personId = ''] = recollection.people;
  for (const answer of answers) {
    const { failure } = await callApi(
      SUGGESTIONS_PATH,
      jsonOptions('POST', {
        [wireFields.author]: author,
        [wireFields.kind]: SuggestionKind.PERSON,
        [wireFields.message]: answer,
        [wireFields.personId]: personId,
        [wireFields.personName]: subjectFor(recollection),
        [wireFields.recollectionId]: recollection.id,
      }),
    );
    if (failure != null) {
      return failure;
    }
  }
  return null;
}
