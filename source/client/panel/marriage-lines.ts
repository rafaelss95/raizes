import type { Marriage } from '#source/client/family/marriages';
import { escapedHtml } from '#source/client/page/dom';
import { chipsHtml } from '#source/client/panel/chips';
import { detailLineHtml } from '#source/client/panel/detail-line';
import { factHtml } from '#source/client/panel/facts';
import { placesHtml } from '#source/client/panel/place-lines';
import { textWithoutPlaces } from '#source/client/panel/text-without-places';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { labeledText } from '#source/client/texts/export-texts';
import {
  endLine,
  marriageListTexts,
  withoutChildrenText,
} from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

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
  return `${noteHtml(`${children}:`)}${chipsHtml(childIds)}${noteHtml(rest)}`;
}

function dateHtml({ places, text }: Marriage): string {
  const names = places.map(({ place }) => place);
  const written = textWithoutPlaces(text, names);
  return `<div>${factHtml({
    placesHtml: placesHtml(places, panelCopy.marriage),
    source: null,
    text: written.length === 0 ? marriageListTexts.unknownDate : written,
  })}</div>`;
}

function documentsHtml({ documentIds }: Marriage): string {
  const documents = shownDocuments();
  const buttons = documentIds.flatMap((documentId) => {
    const document = documents.find(({ id }) => id === documentId);
    return document == null
      ? []
      : `<button class="marriage-document" type="button" data-document="${documentId}">${document.isLocked === true ? `${lockIconHtml('lock-drawing')} ` : ''}${escapedHtml(`${document.title}, ${document.year}`)}</button>`;
  });
  return buttons.join('');
}

function marriageHtml(marriage: Marriage): string {
  const { end, note } = marriage;
  return [
    partnerHtml(marriage),
    dateHtml(marriage),
    noteHtml(end == null ? null : endLine(end)),
    childrenHtml(marriage),
    noteHtml(note),
    documentsHtml(marriage),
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
  return `${chipsHtml([partnerId])}${noteHtml(partnerWord)}${union}`;
}
