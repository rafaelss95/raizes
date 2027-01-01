import type { Layout } from '#source/client/tree/layout-types';
import { viewState } from '#source/client/app/view-state';
import { isMatch, isTreeFiltered } from '#source/client/controls/tree-matches';
import { personOf } from '#source/client/family/family-store';
import { worldElement } from '#source/client/page/areas';
import { currentCanopy } from '#source/client/tree/canopy-store';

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
  const lit = litPeople(layout);
  const accent = 'var(--accent)';
  for (const path of worldElement().querySelectorAll<SVGPathElement>('svg path[data-parent]')) {
    const { child = '', parent = '' } = path.dataset;
    const isOnPath = lit != null && lit.has(parent) && lit.has(child);
    paintPath(path, isOnPath ? accent : (path.dataset.color ?? ''), isOnPath, lit != null);
  }
  for (const card of worldElement().querySelectorAll<HTMLElement>('.card')) {
    paintCard(card, lit);
  }
}

function linkedPeople(
  id: string,
  nextIds: (current: string) => ReadonlyArray<string>,
): Set<string> {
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
  const above = linkedPeople(activeId, (id) =>
    edges.flatMap((edge) => (edge.child === id ? [edge.parent] : [])),
  );
  const below =
    activeId === rootId
      ? []
      : linkedPeople(activeId, (id) =>
          edges.flatMap(({ child, parent }) =>
            parent === id && personOf(child).isCollateral !== true ? [child] : [],
          ),
        );
  return new Set([[...above], [...below], rootId].flat());
}

function paintCard(card: HTMLElement, lit: ReadonlySet<string> | null): void {
  const { id = '' } = card.dataset;
  const isHit = isMatch(id);
  const isLit = lit == null || lit.has(id);
  card.style.setProperty('opacity', isLit ? '1' : '0.45');
  card.classList.toggle('filter-hit', isTreeFiltered() && isHit);
  card.classList.toggle('on-the-way', !isHit);
  card.classList.toggle('selected', viewState.selectedId === id);
}

function paintPath(
  path: SVGPathElement,
  color: string,
  isOnPath: boolean,
  isAnyLit: boolean,
): void {
  const isStroke = path.getAttribute('fill') === 'none';
  const restingOpacity = isStroke ? 0.85 : 1;
  const litOpacity = isOnPath ? 1 : 0.2;
  path.setAttribute('opacity', String(isAnyLit ? litOpacity : restingOpacity));
  if (isStroke) {
    path.setAttribute('stroke', color);
    path.setAttribute('stroke-width', isOnPath ? '3' : '2');
    return;
  }
  path.setAttribute('fill', color);
  if (isOnPath) {
    const { nextElementSibling: gaps } = path;
    path.parentNode?.append(path, ...(gaps?.matches('.limb-gaps') === true ? [gaps] : []));
  }
}
