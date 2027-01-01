import type { Person } from '#source/client/family/family-types';
import type { Layout } from '#source/client/tree/layout-types';
import { viewState } from '#source/client/app/view-state';
import {
  isConfirmationNarrowed,
  isInConfirmation,
  isKeptByConfirmation,
} from '#source/client/controls/confirmation-filter';
import { personOf } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { worldElement } from '#source/client/page/areas';
import { currentCanopy } from '#source/client/tree/canopy-store';

const legendTests = new Map<string, LegendTest>([
  ['deceased', ({ isDeceased }): boolean => isDeceased === true],
  ['family', ({ proof }): boolean => !isDocumented(proof) && proof !== Proof.INDEXED],
  ['green', ({ proof }): boolean => isDocumented(proof)],
  ['indexed', ({ proof }): boolean => proof === Proof.INDEXED],
]);
let hoveredId: string | null = null;

export function activeFilters(): ReadonlyArray<string> {
  const { legendFilter } = viewState;
  return legendFilter == null ? [] : [legendFilter];
}

export function isLegendMatch(filter: string, side: string | null, person: Person): boolean {
  return legendTests.get(filter)?.(person, side) ?? true;
}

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
  const filters = activeFilters();
  for (const card of worldElement().querySelectorAll<HTMLElement>('.card')) {
    paintCard(card, lit, filters);
  }
}

function isConfirmedEnough(id: string, lit: ReadonlySet<string> | null): boolean {
  return isInConfirmation(id) || (lit?.has(id) === true && isKeptByConfirmation(id));
}

function isDocumented(proof: Proof): boolean {
  return proof === Proof.CERTIFICATE || proof === Proof.ORIGINAL;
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

function paintCard(
  card: HTMLElement,
  lit: ReadonlySet<string> | null,
  filters: ReadonlyArray<string>,
): void {
  const { id = '', side = null } = card.dataset;
  const person = personOf(id);
  const isSelected = viewState.selectedId === id;
  const isHit =
    isConfirmedEnough(id, lit) && filters.every((filter) => isLegendMatch(filter, side, person));
  const isFiltered = filters.length > 0 || isConfirmationNarrowed();
  const opacity = cardOpacity({ isHit, isLit: lit == null || lit.has(id) });
  card.style.setProperty('opacity', String(opacity));
  card.classList.toggle('legend-hit', isFiltered && isHit);
  card.classList.toggle('selected', isSelected);
}

function cardOpacity({ isHit, isLit }: CardState): number {
  if (!isHit) {
    return 0.16;
  }
  return isLit ? 1 : 0.45;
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

type CardState = { isHit: boolean; isLit: boolean };

type LegendTest = (person: Person, side: string | null) => boolean;
