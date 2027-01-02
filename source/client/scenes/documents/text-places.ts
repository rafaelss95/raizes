import type { FamilyDocument, SummaryLink, TextPlace } from '#source/client/family/family-types';

const ITEM_SELECTOR = '[data-places]';

export function joinedPlaces(places: ReadonlyArray<TextPlace>): ReadonlyArray<TextPlace> {
  const byPassage = new Map<number, TextPlace>();
  for (const place of places) {
    const { firstLine, lastLine, passage } = place;
    const known = byPassage.get(passage) ?? place;
    byPassage.set(passage, {
      firstLine: Math.min(firstLine, known.firstLine),
      lastLine: Math.max(lastLine, known.lastLine),
      passage,
    });
  }
  return [...byPassage.values()];
}

export function personPassage({ ownerIds, passages }: FamilyDocument, personId: string): number {
  return ownerIds.length > 1 && ownerIds.includes(personId)
    ? passages.findIndex(({ lines }) => lines.some(({ text }) => text.includes(`|${personId}]`)))
    : -1;
}

export function selectedIds(text: HTMLElement): ReadonlyArray<string> {
  const selection = document.getSelection();
  if (selection == null || selection.isCollapsed || !text.contains(selection.anchorNode)) {
    return [];
  }
  const range = selection.getRangeAt(0);
  return [...text.querySelectorAll<HTMLElement>(ITEM_SELECTOR)].flatMap((element) =>
    range.intersectsNode(element) ? (element.dataset.item ?? []) : [],
  );
}

export function summaryPlaces(
  sentence: string,
  links: ReadonlyArray<SummaryLink>,
): ReadonlyArray<TextPlace> {
  return links.filter(({ text }) => sentence.includes(text) || text.includes(sentence.trim()));
}
