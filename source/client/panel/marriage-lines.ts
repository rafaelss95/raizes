import type { PersonPlace } from '#source/client/family/family-types';
import type { Marriage } from '#source/client/family/marriages';
import type { Fact, FactOrigin } from '#source/client/panel/facts';
import { HelpTopic, withHelpHtml } from '#source/client/controls/help-button';
import { Proof } from '#source/client/family/family-types';
import { escapedHtml } from '#source/client/page/dom';
import { chipsHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { valueHtml } from '#source/client/panel/fact-markup';
import { factOf, factWithOrigin, OriginLayout } from '#source/client/panel/facts';
import { factPlace } from '#source/client/panel/place-lines';
import { factSourceLink } from '#source/client/panel/source-links';
import { placedText } from '#source/client/panel/text-without-places';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { capitalized } from '#source/client/texts/joined-text';
import { labeledText } from '#source/client/texts/labeled-text';
import {
  endLine,
  marriageListTexts,
  withoutChildrenText,
} from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

export function marriageFacts(marriages: ReadonlyArray<Marriage>): ReadonlyArray<Fact> {
  return marriages.map((marriage) => {
    const fact = weddingFact(marriage);
    return { ...fact, origins: [fact.origins, documentOrigins(marriage)].flat() };
  });
}

export function marriageLines(marriages: ReadonlyArray<Marriage>): ReadonlyArray<string> {
  return marriages.map((marriage) => detailLineHtml(marriage.label, marriageHtml(marriage)));
}

function childrenHtml({ childIds, isChildless, otherChildren }: Marriage): string {
  const { children, otherChildren: othersLabel } = marriageListTexts;
  const others = otherChildren.join('; ');
  if (childIds.length === 0) {
    return noteHtml(
      labeledText(children, others.length === 0 ? withoutChildrenText(isChildless) : others),
    );
  }
  const rest = others.length === 0 ? null : labeledText(othersLabel, others);
  return `<div class="link-reason">${withHelpHtml(HelpTopic.CHILDREN, children)}</div>${chipsHtml(childIds)}${noteHtml(rest)}`;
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

function documentOrigins({ documentIds }: Marriage): ReadonlyArray<FactOrigin> {
  const documents = shownDocuments();
  return documentIds.flatMap((documentId) =>
    documents.some(({ id }) => id === documentId)
      ? [{ layout: OriginLayout.PLAIN, proof: null, source: factSourceLink(documentId) }]
      : [],
  );
}

function marriageHtml(marriage: Marriage): string {
  const { end, note } = marriage;
  return [
    partnerHtml(marriage),
    `<div>${valueHtml(weddingFact(marriage).value)}</div>`,
    noteHtml(end == null || end === marriageListTexts.unknownEnd ? null : endLine(end)),
    childrenHtml(marriage),
    noteHtml(note),
  ].join('');
}

function noteHtml(text: string | null): string {
  return text == null ? '' : `<div class="link-reason">${escapedHtml(text)}</div>`;
}

function partnerHtml({ isUnion, name, partnerId, partnerWord }: Marriage): string {
  if (partnerId == null) {
    return `<div><b>${escapedHtml(name)}</b></div>`;
  }
  const union = isUnion ? `<div class="partnership-note">${panelCopy.partnershipNote}</div>` : '';
  return `${chipsHtml([partnerId])}${noteHtml(partnerWord == null ? null : capitalized(partnerWord))}${union}`;
}

type Wedding = {
  label: string;
  places: ReadonlyArray<PersonPlace>;
  proof: Proof | null;
  text: string;
};
