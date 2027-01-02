import type { Family, Person } from '#source/client/family/family-types';
import { viewState } from '#source/client/app/view-state';
import { childrenOfCouple, couplesOf } from '#source/client/family/couples';
import { setFamily } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { knownPlace } from '#source/client/family/known-places';
import { marriagesOf } from '#source/client/family/marriages';
import { momentIn, yearOf } from '#source/client/family/written-moment';
import { factsOf } from '#source/client/panel/fact-lines';
import { personFacts } from '#source/client/scenes/book/book-people';
import { sheetContents } from '#source/client/scenes/family-reports/sheet-contents';

const SEPARATOR = ',';
const marriageFacts: ReadonlySet<LifeFact> = new Set([LifeFact.LATER_MARRIAGE, LifeFact.MARRIAGE]);
const YEAR_PATTERN = /\d{4}/gu;

export function sameDataProblems(family: Family): ReadonlyArray<string> {
  setFamily(family);
  viewState.rootId = family.startPersonId;
  const ofPeople = family.people.flatMap((person, index) =>
    [
      isToldInBook(person) ? [] : ['a fact in the book'],
      isToldInSheet(person) ? [] : ['a fact in the family sheet'],
      hasSameChildren(person) ? [] : ['the children in the family sheet'],
      hasSameYears(person) ? [] : ['a year on the card'],
    ]
      .flat()
      .map(
        (subject) =>
          `Person ${String(index + 1)} of the family data has ${subject} that differs from the page of the person`,
      ),
  );
  return [ofPeople, spellingProblems(family)].flat();
}

function factTexts(person: Person): ReadonlyArray<string> {
  return factsOf(person, marriagesOf(person).length === 0).flatMap(({ text }) =>
    text.length === 0 ? [] : [text],
  );
}

function hasSameChildren({ children, id }: Person): boolean {
  return couplesOf(id).every((couple) => {
    const ofCouple = childrenOfCouple(couple);
    const inOrder = children.filter((child) => ofCouple.includes(child));
    return inOrder.join(SEPARATOR) === ofCouple.join(SEPARATOR);
  });
}

function hasSameYears({ birth = '', death = '', shortBirth, shortDeath = '' }: Person): boolean {
  return [
    [birth, shortBirth],
    [death, shortDeath],
  ].every(([text = '', card = '']) => {
    const moment = momentIn(text);
    const years: ReadonlyArray<string> = card.match(YEAR_PATTERN) ?? [];
    return moment == null || years.length === 0 || years.includes(String(yearOf(moment)));
  });
}

function isToldInBook(person: Person): boolean {
  const told = new Set(personFacts(person).map(({ text }) => text));
  return factTexts(person).every((text) => told.has(text));
}

function isToldInSheet(person: Person): boolean {
  const [couple] = couplesOf(person.id);
  const column =
    couple == null ? null : sheetContents(couple).people.find(({ id }) => id === person.id);
  if (column == null) {
    return true;
  }
  const told = new Set<string>(Object.values(column.facts));
  return factsOf(person).every(
    ({ fact, text }) => fact == null || marriageFacts.has(fact) || told.has(text),
  );
}

function spellingProblems({ people, places }: Family): ReadonlyArray<string> {
  const spellings = new Map<string, string>();
  return people.flatMap(({ places: ofPerson = [] }, index) =>
    ofPerson.flatMap(({ place }) => {
      const known = knownPlace(places, place);
      if (known == null) {
        return [];
      }
      const key = [known.placeId, known.detail].join(SEPARATOR);
      const first = spellings.get(key) ?? place;
      spellings.set(key, first);
      return first === place
        ? []
        : [`Person ${String(index + 1)} of the family data writes a place in a second way`];
    }),
  );
}
