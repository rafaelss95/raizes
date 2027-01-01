import type { Person } from '#source/client/family/family-types';
import type { Fact } from '#source/client/panel/facts';
import { marriagesOf } from '#source/client/family/marriages';
import { escapedHtml } from '#source/client/page/dom';
import { factsOf } from '#source/client/panel/fact-lines';
import { marriageFacts } from '#source/client/panel/marriage-lines';
import { isClosedToGuest } from '#source/client/panel/person-details';

export function evidenceHtml(person: Person): string | null {
  if (isClosedToGuest(person)) {
    return null;
  }
  const marriages = marriagesOf(person);
  const facts = [factsOf(person, marriages.length === 0), marriageFacts(marriages)].flat();
  const provenFacts = facts.filter(({ originsHtml }) => originsHtml.length > 0);
  return provenFacts.length === 0 ? null : provenFacts.map((fact) => rowHtml(fact)).join('');
}

function rowHtml({ label, originsHtml }: Fact): string {
  return `<div class="fact-evidence"><b class="fact-evidence-name">${escapedHtml(label)}</b>${originsHtml}</div>`;
}
