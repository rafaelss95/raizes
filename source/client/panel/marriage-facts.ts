import type { PersonPlace } from '#source/client/family/family-types';
import type { Marriage } from '#source/client/family/marriages';
import type { Fact, FactOrigin } from '#source/client/panel/facts';
import { Proof } from '#source/client/family/family-types';
import { factOf, factWithOrigin, OriginLayout } from '#source/client/panel/facts';
import { factPlace } from '#source/client/panel/place-lines';
import { factSourceLink } from '#source/client/panel/source-links';
import { placedText } from '#source/client/panel/text-without-places';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { marriageListTexts } from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function marriageFacts(marriages: ReadonlyArray<Marriage>): ReadonlyArray<Fact> {
  const shownIds = new Set(shownDocuments().map(({ id }) => id));
  return marriages.map((marriage) => {
    const fact = weddingFact(marriage);
    return { ...fact, origins: [fact.origins, documentOrigins(marriage, shownIds)].flat() };
  });
}

export function weddingFact({ label, places, proof, text }: Wedding): Fact {
  const names = places.map(({ place }) => place);
  const [place = null] = names;
  const isEmpty = text.length + names.length === 0;
  const told = panelCopy.isToldByFamily(text) ? Proof.FAMILY : null;
  const placed = placedText(isEmpty ? marriageListTexts.unknownDate : text, place, names);
  const fact = factOf(label, {
    ...placed,
    place: factPlace(places, panelCopy.marriage, placed.text),
    source: null,
  });
  return factWithOrigin(fact, proof ?? told);
}

function documentOrigins(
  { documentIds }: Marriage,
  shownIds: ReadonlySet<string>,
): ReadonlyArray<FactOrigin> {
  return documentIds.flatMap((documentId) =>
    shownIds.has(documentId)
      ? [{ layout: OriginLayout.PLAIN, proof: null, source: factSourceLink(documentId) }]
      : [],
  );
}

type Wedding = {
  label: string;
  places: ReadonlyArray<PersonPlace>;
  proof: Proof | null;
  text: string;
};
