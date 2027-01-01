import { isViewer } from '#source/client/app/viewer';
import { firstName } from '#source/client/family/names';
import { ancestorDepths, byGender, isFemale } from '#source/client/family/relatives';
import { ancestorWords } from '#source/client/texts/generation-words';
import { kinshipWindowCopy } from '#source/client/texts/kinship-window-texts';

export function pathKinship(id: string, endpointIds: ReadonlyArray<string>): string | null {
  const descendants = endpointIds.flatMap((endpointId) => {
    const depth = ancestorDepths(endpointId).get(id) ?? 0;
    return depth === 0 ? [] : [{ depth, endpointId }];
  });
  const [nearest, farther] = descendants.toSorted((one, other) => one.depth - other.depth);
  if (nearest == null) {
    return null;
  }
  const { word } = byGender(id, ancestorWords(nearest.depth));
  if (nearest.depth === farther?.depth) {
    return kinshipWindowCopy.ofBoth(word);
  }
  return isViewer(nearest.endpointId)
    ? kinshipWindowCopy.ofViewer(word, isFemale(id))
    : kinshipWindowCopy.ofPerson(word, firstName(nearest.endpointId));
}
