import type { DocumentMistake } from '#source/client/family/document-record';
import type { Discovery } from '#source/client/family/family-types';
import type { RecordedDocument, RecordedFamily } from '#source/family-file/recorded-family';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { listedText } from '#source/client/texts/joined-text';
import { recordedTexts } from '#source/client/texts/recorded-texts';
import { namesOf } from '#source/family-file/recorded-family';

const { mistakes: texts } = recordedTexts;

export function writtenMistakes(recorded: RecordedFamily): ReadonlyArray<Discovery> {
  return recorded.documents.flatMap((document) =>
    (document.record.mistakes ?? []).map((mistake, index) =>
      mistakeDiscovery(mistake, `mistake-${document.id}-${index + 1}`, document, recorded),
    ),
  );
}

function mistakeDiscovery(
  mistake: DocumentMistake,
  id: string,
  document: RecordedDocument,
  recorded: RecordedFamily,
): Discovery {
  const { kind, personIds } = mistake;
  return {
    documentIds: [document.id],
    id,
    label: `${texts.labels[kind]}, ${document.year}`,
    personIds,
    text: texts.text(kind, mistake),
    title: listedText(namesOf(personIds, recorded)),
    topic: DiscoveryTopic.MISTAKE,
  };
}
