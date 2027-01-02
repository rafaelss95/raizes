import { expect, test } from 'vitest';
import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { Family, Person } from '#source/client/family/family-types';
import { setViewer } from '#source/client/app/viewer';
import { discoverySections, discoverySteps } from '#source/client/discoveries/discovery-sections';
import { DiscoveryTab } from '#source/client/discoveries/discovery-tabs';
import { setFamily } from '#source/client/family/family-store';
import { DiscoveryTopic, Proof } from '#source/client/family/family-types';
import { discoveriesTexts } from '#source/client/texts/discoveries-texts';
import { discoveryFamilyWith, discoveryOf, youngestRemark } from '#tests/support/discovery-family';

const { crimeAbsence, records, topics } = discoveriesTexts;
const bookLives = new Map([['founder', { birthProof: Proof.BOOK }]]);

function cardsIn(tab: DiscoveryTab, changes: Partial<Family> = {}): ReadonlyArray<DiscoveryCard> {
  setFamily(discoveryFamilyWith(changes));
  setViewer(null);
  return discoverySections(tab).flatMap(({ cards }) => cards);
}

function recordNamed(label: string, changes: Partial<Family> = {}): DiscoveryCard | undefined {
  return cardsIn(DiscoveryTab.RECORDS, changes).find((card) => card.label === label);
}

test('finds the longest life with its age', () =>
  expect(recordNamed(records.longestLife)).toMatchObject({
    personIds: ['founder'],
    title: 'Abel Lago, 89 anos',
  }));

test('shows a life with documents beside one that only a book tells', () => {
  const { people } = discoveryFamilyWith();
  const told = people.map((person) =>
    Object.assign(structuredClone(person), bookLives.get(person.id)),
  );
  expect(recordNamed(records.longestLife, { people: told })?.warnings).toContain(
    discoveriesTexts.bookAge,
  );
  expect(recordNamed(records.documentedLife, { people: told })?.title).toBe('Bruno Lago, 70 anos');
});

test('tells the ages of the couple of the youngest marriage', () =>
  expect(recordNamed(records.youngestMarriage)).toMatchObject({
    documentIds: ['wedding'],
    text: 'Casou em abril de 1880 com Bruno Lago, de 30 anos.',
    title: 'Celia Serra, 12 ou 13 anos',
  }));

test('adds a remark only to the holder of the record', () => {
  const card = recordNamed(records.youngestMarriage, { recordRemarks: [youngestRemark] });
  expect(card?.text).toMatch(/A remark\.$/u);
  expect(card?.warnings).toContain('Another age');
  const other = recordNamed(records.youngestMarriage, {
    recordRemarks: [{ ...youngestRemark, subjectId: 'wife' }],
  });
  expect(other?.text).not.toContain('A remark.');
});

test('finds the oldest birth and the oldest document', () => {
  expect(recordNamed(records.oldestBirth)?.title).toBe('Abel Lago, 1800');
  expect(recordNamed(records.oldestDocument)).toMatchObject({
    documentIds: ['list'],
    title: 'Page list, 1820',
  });
});

test.each([
  { birth: '02/05/1700', holder: 'Abel Lago e Elias Lago', isBaptism: true },
  { birth: '1700', holder: 'Abel Lago e Elias Lago', isBaptism: true },
  { birth: '02/05/1699', holder: 'Elias Lago', isBaptism: false },
  { birth: '02/07/1700', holder: 'Abel Lago', isBaptism: true },
])(
  'names who may be the oldest with a birth on $birth and a baptism',
  ({ birth, holder, isBaptism }) => {
    const changes: Readonly<Record<string, Partial<Person>>> = {
      founder: { baptism: '10/06/1700', birth: '', shortBirth: '' },
      son: { birth, shortBirth: `n. ${birth}` },
    };
    const people = discoveryFamilyWith().people.map((person) =>
      Object.assign(structuredClone(person), changes[person.id]),
    );
    const card = recordNamed(records.oldestBirth, { people });
    expect(card?.title.startsWith(`${holder}, `)).toBe(true);
    expect(card?.warnings.includes(discoveriesTexts.baptismBirth)).toBe(isBaptism);
  },
);

test('counts the people of each city', () =>
  expect(recordNamed(records.cities)?.title).toBe('Vila'));

function crimeTitles(changes: Partial<Family> = {}): ReadonlyArray<string> {
  setFamily(discoveryFamilyWith(changes));
  setViewer(null);
  const crimes = discoverySections(DiscoveryTab.CASES).find(
    ({ title }) => title === topics[DiscoveryTopic.CRIME],
  );
  return crimes?.cards.map(({ title }) => title) ?? [];
}

test('says that there is no crime until one is documented', () => {
  expect(crimeTitles()).toStrictEqual([crimeAbsence.title]);
  const discoveries = [discoveryOf(DiscoveryTopic.CRIME, { documentIds: ['list'] })];
  expect(crimeTitles({ discoveries })).toStrictEqual(['Title of crime']);
  expect(crimeTitles({ isGuest: true })).toStrictEqual([]);
});

function workWarnings(
  viewerId: string | null,
  personIds: ReadonlyArray<string>,
): ReadonlyArray<string> | undefined {
  setFamily(
    discoveryFamilyWith({ discoveries: [discoveryOf(DiscoveryTopic.WORK, { personIds })] }),
  );
  setViewer(viewerId);
  const cards = discoverySections(DiscoveryTab.WORK).flatMap((section) => section.cards);
  return cards.find(({ title }) => title === 'Title of work')?.warnings;
}

test('warns about a kinship without proof', () => {
  const { weakKinship, weakKinshipWithViewer } = discoveriesTexts;
  expect(workWarnings('son', ['founder'])).toStrictEqual([weakKinshipWithViewer]);
  expect(workWarnings(null, ['founder'])).toStrictEqual([weakKinship]);
});

test('names who has a kinship without proof when the others have it', () => {
  const { weakKinshipOf, weakKinshipWithViewerOf } = discoveriesTexts;
  const personIds = ['founder', 'son'];
  expect(workWarnings('son', personIds)).toStrictEqual([weakKinshipWithViewerOf('Abel Lago')]);
  expect(workWarnings(null, personIds)).toStrictEqual([weakKinshipOf('Abel Lago')]);
});

test('works out every tab before the window opens, and only once', () => {
  setFamily(discoveryFamilyWith());
  setViewer(null);
  for (const step of discoverySteps()) {
    step();
  }
  const known = discoverySections(DiscoveryTab.RECORDS);
  expect(discoverySections(DiscoveryTab.RECORDS)).toBe(known);
  setFamily(discoveryFamilyWith());
  expect(discoverySections(DiscoveryTab.RECORDS)).not.toBe(known);
});

test('writes the discoveries again for another viewer', () => {
  setFamily(discoveryFamilyWith());
  setViewer(null);
  const ofNobody = discoverySections(DiscoveryTab.RECORDS);
  setViewer('founder');
  expect(discoverySections(DiscoveryTab.RECORDS)).not.toBe(ofNobody);
});

test('shows the mistakes of the papers in a topic of their own', () => {
  const discoveries = [discoveryOf(DiscoveryTopic.MISTAKE, { documentIds: ['list'] })];
  expect(cardsIn(DiscoveryTab.MISTAKES, { discoveries })).toMatchObject([
    { documentIds: ['list'], title: 'Title of mistake' },
  ]);
  expect(cardsIn(DiscoveryTab.MISTAKES)).toStrictEqual([]);
});
