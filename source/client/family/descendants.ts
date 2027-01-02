import type { Couple } from '#source/client/family/couples';
import { childrenOfCouple, couplesOf } from '#source/client/family/couples';
import { isWeakLinkBetween } from '#source/client/family/link-level';
import { childIds, idsInBirthOrder, parentIds } from '#source/client/family/relatives';

export const ROOT_NUMBER = '1';
export const SAMPLE_NUMBER = `${ROOT_NUMBER}.2.3`;

export enum DescentState {
  AFTER_PROBABLE = 'after-probable',
  FIRM = 'firm',
  PROBABLE = 'probable',
}

const inheritedStates = {
  [DescentState.AFTER_PROBABLE]: DescentState.AFTER_PROBABLE,
  [DescentState.FIRM]: DescentState.FIRM,
  [DescentState.PROBABLE]: DescentState.AFTER_PROBABLE,
} satisfies Record<DescentState, DescentState>;

export function descendantsOf(rootIds: ReadonlyArray<string>): ReadonlyArray<Generation> {
  const numbers = new Map(rootIds.map((id) => [id, ROOT_NUMBER]));
  const generations: Generation[] = [];
  const root: Lineage = { ids: rootIds, number: ROOT_NUMBER, state: DescentState.FIRM };
  let parents = [root].flat();
  while (parents.length > 0) {
    const families = parents.flatMap((parent) => familiesOf(parent, numbers));
    if (families.length > 0) {
      generations.push({ families });
    }
    parents = families.flatMap(({ children }) =>
      children.flatMap(({ firstNumber, id, number, state }) =>
        firstNumber == null ? [{ ids: [id], number, state }] : [],
      ),
    );
  }
  return generations;
}

export function descendantCount(generations: ReadonlyArray<Generation>): number {
  return generations.flatMap(({ families }) =>
    families.flatMap(({ children }) => children.filter(({ firstNumber }) => firstNumber == null)),
  ).length;
}

function sharedChildIds([first = '', ...others]: ReadonlyArray<string>): ReadonlyArray<string> {
  return idsInBirthOrder(
    childIds(first).filter((id) => others.every((other) => parentIds(id).includes(other))),
  );
}

function familiesOf(
  { ids, number, state }: Lineage,
  numbers: Map<string, string>,
): ReadonlyArray<DescendantFamily> {
  const children = new Map(
    sharedChildIds(ids).map((id, index) => {
      const childNumber = `${number}.${String(index + 1)}`;
      const firstNumber = numbers.get(id) ?? null;
      numbers.set(id, firstNumber ?? childNumber);
      return [id, { firstNumber, id, number: childNumber, state: stateOf(id, ids, state) }];
    }),
  );
  const [first = ''] = ids;
  return couplesOf(first).flatMap((couple) => {
    const ofCouple = childrenOfCouple(couple).flatMap((id) => children.get(id) ?? []);
    const otherId = couple.ids.find((id) => id !== first) ?? null;
    return ofCouple.length === 0
      ? []
      : [{ children: ofCouple, couple, number, otherId, parentId: first }];
  });
}

function stateOf(id: string, ids: ReadonlyArray<string>, ofParent: DescentState): DescentState {
  if (ids.some((parentId) => isWeakLinkBetween(parentId, id))) {
    return DescentState.PROBABLE;
  }
  return inheritedStates[ofParent];
}

export type Descendant = {
  firstNumber: string | null;
  id: string;
  number: string;
  state: DescentState;
};

export type DescendantFamily = {
  children: ReadonlyArray<Descendant>;
  couple: Couple;
  number: string;
  otherId: string | null;
  parentId: string;
};

export type Generation = { families: ReadonlyArray<DescendantFamily> };

type Lineage = { ids: ReadonlyArray<string>; number: string; state: DescentState };
