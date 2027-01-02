import type { Layout } from '#source/client/tree/layout-types';
import { viewState } from '#source/client/app/view-state';
import { isMatch, isTreeSearched } from '#source/client/controls/tree-matches';
import { personOf } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { currentCanopy } from '#source/client/tree/canopy-store';
import { changeMarks } from '#source/client/tree/canopy-world';
import { CardMatch } from '#source/client/tree/world-look';

let hoveredId: string | null = null;

export function isPersonHovered(id: string | null): boolean {
  return hoveredId === id;
}

export function setHoveredPerson(id: string | null): void {
  hoveredId = id;
}

export function updateHighlight(): void {
  const layout = currentCanopy();
  if (layout == null) {
    return;
  }
  changeMarks({
    litIds: litPeople(layout),
    matchById: new Map(layout.placedPeople.map(({ id }) => [id, cardMatch(id)])),
    selectedId: viewState.selectedId,
  });
}

function cardMatch(id: string): CardMatch {
  if (!isMatch(id)) {
    return CardMatch.ON_THE_WAY;
  }
  return isTreeSearched() ? CardMatch.HIT : CardMatch.NONE;
}

function linkedPeople(
  id: string,
  nextIds: (current: string) => ReadonlyArray<string>,
): ReadonlySet<string> {
  const reached = new Set([id]);
  for (const current of reached) {
    for (const next of nextIds(current)) {
      reached.add(next);
    }
  }
  return reached;
}

function litPeople({ edges, positions }: Layout): ReadonlySet<string> | null {
  const { rootId, selectedId } = viewState;
  const activeId = hoveredId ?? selectedId;
  if (activeId == null || !positions.has(activeId)) {
    return null;
  }
  const byChild = groupedBy(edges, ({ child }) => child);
  const byParent = groupedBy(edges, ({ parent }) => parent);
  const above = linkedPeople(activeId, (id) => (byChild.get(id) ?? []).map(({ parent }) => parent));
  const below =
    activeId === rootId
      ? []
      : linkedPeople(activeId, (id) =>
          (byParent.get(id) ?? []).flatMap(({ child }) =>
            personOf(child).isCollateral === true ? [] : [child],
          ),
        );
  return new Set([[...above], [...below], rootId].flat());
}
