import type { ToldFiliation } from '#source/client/family/document-record';
import type { Citation } from '#source/family-file/citations';
import type { StoredPerson } from '#source/family-file/stored-family';
import { isOutsideMarriage } from '#source/client/family/filiation';
import { recordedFactsTexts } from '#source/client/texts/recorded-facts-texts';

export function recordedFiliations(
  { isDeceased }: StoredPerson,
  citations: ReadonlyArray<Citation>,
): Pick<StoredPerson, 'filiations'> {
  const filiations = citations
    .toSorted((one, other) => one.document.year.localeCompare(other.document.year))
    .flatMap(
      ({ cited: { filiation }, document: { id, kind, year } }): ReadonlyArray<ToldFiliation> =>
        filiation == null
          ? []
          : [
              {
                documentId: id,
                paper: recordedFactsTexts.fromDocument(kind, year),
                told: filiation,
              },
            ],
    );
  const isShown = isDeceased === true && filiations.some(({ told }) => isOutsideMarriage(told));
  return isShown ? { filiations } : {};
}
