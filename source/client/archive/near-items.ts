import type { ArchiveItem, ArchiveSection } from '#source/client/archive/archive-items';
import { isViewer } from '#source/client/app/viewer';
import { isLockedDocument } from '#source/client/family/document-access';
import { firstName } from '#source/client/family/names';
import { nearestToPersonId, viewerDepth } from '#source/client/family/viewer-family';
import { archiveTexts, nearestPapersText } from '#source/client/texts/archive-texts';

const GREAT_GRANDPARENTS_LEVEL = 3;
const MOST_NEAR_ITEMS = 12;

export function nearSections(items: ReadonlyArray<ArchiveItem>): ReadonlyArray<ArchiveSection> {
  const near = items.flatMap((item) => {
    const isShown =
      item.documents.length > 0 && !item.documents.some((document) => isLockedDocument(document));
    const depth = viewerDepth(item.main.ownerIds);
    return isShown && depth != null && depth <= GREAT_GRANDPARENTS_LEVEL ? [{ depth, item }] : [];
  });
  const nearestItems = near
    .toSorted((one, other) => one.depth - other.depth)
    .slice(0, MOST_NEAR_ITEMS)
    .map(({ item }) => item);
  const personId = nearestToPersonId();
  if (personId == null || nearestItems.length === 0) {
    return [];
  }
  const title = isViewer(personId) ? archiveTexts.nearest : nearestPapersText(firstName(personId));
  return [{ items: nearestItems, title }];
}
