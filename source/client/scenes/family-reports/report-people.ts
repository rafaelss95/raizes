import type { Descendant } from '#source/client/family/descendants';
import { viewState } from '#source/client/app/view-state';
import { DescentState } from '#source/client/family/descendants';
import { personOf } from '#source/client/family/family-store';
import { filiationState } from '#source/client/family/filiation';
import { linkDoubt } from '#source/client/family/link-doubt';
import { isWeakLevel, parentageLevel } from '#source/client/family/link-level';
import { personUnions } from '#source/client/family/person-unions';
import { ancestorDepths } from '#source/client/family/relatives';
import { bookYears } from '#source/client/scenes/book/book-people';
import {
  alreadyListedText,
  outsideChildrenText,
  weakParentsText,
  stateText,
  unionText,
} from '#source/client/texts/family-reports-texts';
import { filiationTexts } from '#source/client/texts/filiation-texts';

export function isInDirectLine(id: string): boolean {
  return ancestorDepths(viewState.rootId).has(id);
}

export function personLine({ firstNumber, id, state }: Descendant): PersonLine {
  const person = personOf(id);
  const unions = personUnions(person);
  const otherChildren = unions.flatMap((union) => union.otherChildren);
  const filiation = filiationState(person);
  const details =
    firstNumber == null
      ? [
          filiation == null ? [] : filiationTexts.reported[filiation],
          unions.map((union) => unionText(union)),
          otherChildren.length === 0 ? [] : outsideChildrenText(otherChildren),
        ].flat()
      : [alreadyListedText(firstNumber)];
  return { details, name: person.name, warning: warningOf(id, state), years: bookYears(person) };
}

function warningOf(id: string, state: DescentState): string | null {
  const level = parentageLevel(id);
  switch (state) {
    case DescentState.AFTER_PROBABLE:
    case DescentState.FIRM:
      return stateText(state);
    case DescentState.PROBABLE:
      return isWeakLevel(level)
        ? weakParentsText(level, linkDoubt(personOf(id))?.reason ?? null)
        : stateText(state);
  }
}

export type PersonLine = {
  details: ReadonlyArray<string>;
  name: string;
  warning: string | null;
  years: string | null;
};
