import type { Descendant } from '#source/client/family/descendants';
import { viewState } from '#source/client/app/view-state';
import { DescentState } from '#source/client/family/descendants';
import { personOf } from '#source/client/family/family-store';
import { linkDoubt } from '#source/client/family/link-doubt';
import { personUnions } from '#source/client/family/person-unions';
import { ancestorDepths } from '#source/client/family/relatives';
import { bookYears } from '#source/client/scenes/book/book-people';
import { kinshipText } from '#source/client/scenes/book/person-pages';
import {
  alreadyListedText,
  outsideChildrenText,
  probableText,
  stateText,
  unionText,
} from '#source/client/texts/family-reports-texts';

export function isInDirectLine(id: string): boolean {
  return ancestorDepths(viewState.rootId).has(id);
}

export function personLine({ firstNumber, id, state }: Descendant): PersonLine {
  const person = personOf(id);
  const unions = personUnions(person);
  const otherChildren = unions.flatMap((union) => union.otherChildren);
  const details =
    firstNumber == null
      ? [
          unions.map((union) => unionText(union)),
          otherChildren.length === 0 ? [] : outsideChildrenText(otherChildren),
        ].flat()
      : [alreadyListedText(firstNumber)];
  return {
    details,
    kinship: isInDirectLine(id) ? kinshipText(viewState.rootId, id) : '',
    name: person.name,
    warning: warningOf(id, state),
    years: bookYears(person),
  };
}

function warningOf(id: string, state: DescentState): string | null {
  switch (state) {
    case DescentState.AFTER_PROBABLE:
    case DescentState.FIRM:
      return stateText(state);
    case DescentState.PROBABLE:
      return probableText(linkDoubt(personOf(id))?.reason ?? null);
  }
}

export type PersonLine = {
  details: ReadonlyArray<string>;
  kinship: string;
  name: string;
  warning: string | null;
  years: string | null;
};
