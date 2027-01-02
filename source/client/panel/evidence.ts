import type { Person } from '#source/client/family/family-types';
import type { Fact } from '#source/client/panel/facts';
import { marriagesOf } from '#source/client/family/marriages';
import { isClosedToGuest } from '#source/client/panel/closed-person';
import { factsOf } from '#source/client/panel/fact-lines';
import { marriageFacts } from '#source/client/panel/marriage-facts';

export function provenFacts(person: Person): ReadonlyArray<Fact> {
  if (isClosedToGuest(person)) {
    return [];
  }
  const marriages = marriagesOf(person);
  const facts = [factsOf(person, marriages.length === 0), marriageFacts(marriages)].flat();
  return facts.filter(({ origins }) => origins.length > 0);
}
