import type { Addition, Edit, TreeChange } from '#source/client/tree-changes/change-types';
import { ChangeKind } from '#source/client/tree-changes/change-types';

export function additionOf(change: TreeChange): Addition | null {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return change;
    case ChangeKind.DOCUMENT:
    case ChangeKind.EDIT:
    case ChangeKind.HYPOTHESIS:
    case ChangeKind.LINK:
    case ChangeKind.TEXT:
      return null;
  }
}

export function editOrNull(change: TreeChange): Edit | null {
  switch (change.kind) {
    case ChangeKind.ADDITION:
    case ChangeKind.DOCUMENT:
      return null;
    case ChangeKind.EDIT:
      return change;
    case ChangeKind.HYPOTHESIS:
    case ChangeKind.LINK:
    case ChangeKind.TEXT:
      return null;
  }
}

export function peopleNeededBy(change: TreeChange): ReadonlyArray<string> {
  const { otherParentId, relativeId } = additionOf(change) ?? {};
  const { people = [] } = editOrNull(change) ?? {};
  const edited = people.flatMap(({ personId, values: { godparents = [] } }) =>
    [personId, godparents.flatMap((godparent) => godparent.personId ?? [])].flat(),
  );
  return [relativeId ?? [], otherParentId ?? [], edited].flat();
}
