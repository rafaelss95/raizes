import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { kinshipOf } from '#source/client/family/kinship';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import { ownerText, possessiveWords } from '#source/client/texts/documents-texts';

export function kinshipToRoot(id: string): string {
  const { rootId } = viewState;
  return id === rootId
    ? ''
    : ownerText({
        kinship: kinshipOf(rootId, id),
        ownerName: rootNameUnlessViewer(),
        possessive: byGender(id, possessiveWords),
      });
}

export function rootNameUnlessViewer(): string | null {
  const { rootId } = viewState;
  return isViewer(rootId) ? null : firstName(rootId);
}
