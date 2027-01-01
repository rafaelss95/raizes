import {
  ancestorDepths,
  childIds,
  parentIds,
  partnerIds,
  siblingsWithoutParents,
} from '#source/client/family/relatives';

export enum Heading {
  DOWN = 'down',
  PARTNER = 'partner',
  SIBLING = 'sibling',
  UP = 'up',
}

export function pathBetween(first: string, second: string): ReadonlyArray<PathStep> {
  const top = closestCommonAncestor(first, second);
  return top == null ? shortestPath(first, second) : pathThrough(first, second, top);
}

function climbTo(from: string, top: string): ReadonlyArray<string> {
  if (from === top) {
    return [from];
  }
  const total = ancestorDepths(from).get(top) ?? 0;
  const next = parentIds(from).find((parent) => ancestorDepths(parent).get(top) === total - 1);
  return next == null ? [from] : [from, ...climbTo(next, top)];
}

function closestCommonAncestor(first: string, second: string): string | null {
  const fromFirst = ancestorDepths(first);
  const fromSecond = ancestorDepths(second);
  const totals = [...fromFirst].flatMap(([id, depth]) => {
    const other = fromSecond.get(id);
    return other == null ? [] : [{ id, total: depth + other }];
  });
  return totals.toSorted((one, other) => one.total - other.total).at(0)?.id ?? null;
}

function neighbors(id: string): ReadonlyArray<PathStep> {
  return [
    partnerIds(id).map((partner) => ({ heading: Heading.PARTNER, id: partner })),
    parentIds(id).map((parent) => ({ heading: Heading.UP, id: parent })),
    childIds(id).map((child) => ({ heading: Heading.DOWN, id: child })),
    siblingsWithoutParents(id).map((sibling) => ({ heading: Heading.SIBLING, id: sibling })),
  ].flat();
}

function pathThrough(first: string, second: string, top: string): ReadonlyArray<PathStep> {
  const upwardSteps = climbTo(first, top);
  const downwardSteps = climbTo(second, top).toReversed().slice(1);
  return withSharedParents(
    [
      upwardSteps.map((id, index) => ({ heading: index === 0 ? null : Heading.UP, id })),
      downwardSteps.map((id) => ({ heading: Heading.DOWN, id })),
    ].flat(),
  );
}

function shortestPath(first: string, second: string): ReadonlyArray<PathStep> {
  const reached = new Map<string, ReadonlyArray<PathStep>>([
    [first, [{ heading: null, id: first }]],
  ]);
  for (const [current, steps] of reached) {
    for (const step of neighbors(current)) {
      if (reached.has(step.id)) {
        continue;
      }
      const path = [...steps, step];
      if (step.id === second) {
        return withSharedParents(path);
      }
      reached.set(step.id, path);
    }
  }
  return [];
}

function withSharedParents(steps: ReadonlyArray<PathStep>): ReadonlyArray<PathStep> {
  return steps.map((step, index) => {
    const before = steps[index - 1];
    const after = steps[index + 1];
    if (step.heading !== Heading.UP || after?.heading !== Heading.DOWN || before == null) {
      return step;
    }
    const others = parentIds(after.id);
    const spouse = parentIds(before.id).find(
      (parent) => parent !== step.id && others.includes(parent),
    );
    return spouse == null ? step : { ...step, spouse };
  });
}

export type PathStep = { heading: Heading | null; id: string; spouse?: string };
