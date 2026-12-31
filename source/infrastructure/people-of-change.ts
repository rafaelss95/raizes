import type { TreeEntry } from '#source/client/tree-changes/change-types';
import { ChangeKind } from '#source/client/tree-changes/change-types';

export function peopleOfChange(change: TreeEntry['change']): ReadonlyArray<string> {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return [change.relativeId, change.otherParentId ?? []].flat();
    case ChangeKind.EDIT:
      return change.people.map(({ personId }) => personId);
    case ChangeKind.HYPOTHESIS:
      return [change.hypothesisId];
    case ChangeKind.LINK:
      return [change.personId, change.relativeIds].flat();
    case ChangeKind.REDO:
      return [];
    case ChangeKind.TEXT:
      return [change.documentId];
    case ChangeKind.UNDO:
      return [];
  }
}
