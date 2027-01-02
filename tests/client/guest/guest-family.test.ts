import { expect, test } from 'vitest';
import type { Discovery, FamilyDocument, Person } from '#source/client/family/family-types';
import {
  DiscoveryTopic,
  LifeFact,
  Proof,
  RecordName,
  RelationshipKind,
} from '#source/client/family/family-types';
import { guestFamily } from '#source/client/guest/guest-family';
import { companionOf, formerSpouseOf, spouseOf } from '#tests/support/relationships';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleIndexRecord } from '#tests/support/scene-family';

const ALIVE_NAME = 'Eva do Bosque';
const ANCIENT_GENERATION = 7;
const OPEN_FILE = '/documents/doc-02.webp';
const clue = {
  badge: 'Clue',
  bodyHtml: '',
  branch: 'lago',
  id: '',
  isClue: true,
  title: 'A child',
};
const sheet = {
  file: OPEN_FILE,
  height: 10,
  offset: 0,
  page: [0, 0, 1, 1] as const,
  spine: 0,
  width: 10,
};
const widowlessFamily = withPerson('grandmother', { relationships: [] });

function withPerson(
  id: string,
  changes: Partial<Person>,
  family = sampleFamily,
): typeof sampleFamily {
  const people = family.people.map((person) =>
    person.id === id ? { ...person, ...changes } : person,
  );
  return { ...sampleFamily, people };
}

function guestPerson(
  id: string,
  changes: Partial<Person>,
  family = sampleFamily,
): Person | undefined {
  return guestFamily(withPerson(id, changes, family)).people.find((person) => person.id === id);
}

function sampleDocument(changes: Partial<FamilyDocument>): FamilyDocument {
  return {
    address: 'marriage',
    id: 'marriage',
    kind: 'Marriage',
    location: 'North',
    modernText: 'Gil got married',
    ownerIds: ['grandfather'],
    passages: [],
    people: [],
    sheets: [sheet],
    thumbnail: '/documents/doc-02-thumb.webp',
    title: 'Marriage of Gil',
    year: '1950',
    ...changes,
  };
}

test('shows only the name and the place in the tree of the living', () => {
  const aunt = guestPerson('aunt', {
    birth: '01/02/1960',
    details: [{ label: 'Job', text: 'Baker' }],
    links: [{ address: 'https://example.test', title: 'Page' }],
    notes: ['Lives in the north'],
    place: 'North',
    searchNames: ['Evinha'],
    shortBirth: 'n. 1960',
  });
  expect(aunt).toStrictEqual({
    children: [],
    generation: 1,
    id: 'aunt',
    links: [],
    name: 'Eva do Bosque',
    notes: [],
    proof: 'family',
    relationships: [companionOf('companion')],
    sex: 'female',
    shortBirth: '',
    siblings: ['mother'],
  });
});

test('keeps where to look for the dead unless it tells about the living', () => {
  const searchHint = 'Look in the old books';
  expect(guestPerson('grandfather', { searchHint })).toMatchObject({ searchHint });
  expect(guestPerson('grandfather', { searchHint: 'Ask Beto' })).not.toHaveProperty('searchHint');
});

test('keeps the story of the dead without what it tells about the living', () => {
  const grandfather = guestPerson('grandfather', {
    birth: '01/02/1930',
    death: '03/04/1999 (told by Beto)',
    marriage: '1950, with Helena',
    notes: ['Gil sold bread', 'Beto keeps his watch', 'CPF 123.456.789-09', 'Friend of Zulmira'],
    registry: 'Told by Eva',
  });
  expect(grandfather).toMatchObject({
    birth: '01/02/1930',
    death: '03/04/1999',
    isDeceased: true,
    notes: ['Gil sold bread'],
  });
  expect(grandfather).not.toHaveProperty('marriage');
  expect(grandfather).not.toHaveProperty('registry');
});

const documentCases = [
  { count: 1, document: {}, name: 'about the dead' },
  { count: 0, document: { ownerIds: ['aunt'] }, name: 'of someone alive' },
  { count: 0, document: { people: ['grandfather', 'aunt'] }, name: 'with someone alive' },
  {
    count: 0,
    document: { ownerIds: ['grandfather', 'grandmother'] },
    name: 'with a partner who is alive',
  },
  { count: 0, document: { modernText: 'Declared by Beto' }, name: 'that names someone alive' },
  {
    count: 0,
    document: { sheets: [{ ...sheet, file: '/documents/doc-13.webp' }] },
    name: 'that nobody reviewed',
  },
] as const;

test.each(documentCases)('shows $count documents $name', ({ count, document }) => {
  const family = { ...sampleFamily, documents: [sampleDocument(document)] };
  expect(guestFamily(family).documents).toHaveLength(count);
});

test('hides the way to a closed document', () => {
  const closed = 'https://example.test/ark:/61903/3:1:AAA-1';
  const { hypotheses, indexRecords, people } = guestFamily({
    ...withPerson('grandfather', {
      links: [
        { address: `${closed}?cc=1`, title: 'Record' },
        { address: 'https://example.test/open', title: 'Page' },
      ],
    }),
    documents: [sampleDocument({ address: closed, id: 'closed', ownerIds: ['aunt'] })],
    hypotheses: [{ ...clue, bodyHtml: `Gil. <a class="x" href="${closed}">Record</a>` }],
    indexRecords: [{ ...sampleIndexRecord, address: closed }],
  });
  const grandfather = people.find(({ id }) => id === 'grandfather');
  expect(grandfather?.links.map(({ title }) => title)).toStrictEqual(['Page']);
  expect(hypotheses.map(({ bodyHtml }) => bodyHtml)).toStrictEqual(['Gil.']);
  expect(indexRecords).toStrictEqual([]);
});

test('hides where the dead lived and married while a partner is alive', () => {
  const ownPlaces = [
    { fact: LifeFact.BIRTH, label: 'Birth', place: 'North' },
    { fact: LifeFact.BAPTISM, label: 'Baptism', place: 'North' },
    { fact: LifeFact.DEATH, label: 'Death', place: 'South' },
    { fact: LifeFact.BURIAL, label: 'Burial', place: 'South' },
  ];
  const sharedPlaces = [
    { fact: LifeFact.MARRIAGE, label: 'Marriage', place: 'East' },
    { fact: LifeFact.LATER_MARRIAGE, label: 'Marriage', place: 'East' },
    { label: 'Home', place: 'East' },
  ];
  const changes = {
    details: [
      { fact: LifeFact.LATER_MARRIAGE, label: 'Marriage', text: '1960' },
      { label: 'Job', text: 'baker' },
    ],
    places: [ownPlaces, sharedPlaces].flat(),
  };
  const withLivingPartner = guestPerson('grandfather', changes);
  expect(withLivingPartner?.places).toStrictEqual(ownPlaces);
  expect(withLivingPartner?.details).toStrictEqual([{ label: 'Job', text: 'baker' }]);
  const alone = guestPerson('grandfather', { ...changes, relationships: [] }, widowlessFamily);
  expect(alone?.places).toStrictEqual(changes.places);
  expect(alone?.details).toStrictEqual(changes.details);
  expect(guestPerson('aunt', { places: ownPlaces })).not.toHaveProperty('places');
});

test('keeps the reason of a probable place, unless it tells about someone alive', () => {
  const place = { isProbable: true, label: 'Birth', place: 'North' };
  const places = [
    { ...place, reason: 'Only a clue.' },
    { ...place, reason: `${ALIVE_NAME} tells it.` },
  ];
  expect(
    guestPerson('grandfather', { places, relationships: [] }, widowlessFamily)?.places,
  ).toStrictEqual([{ ...place, reason: 'Only a clue.' }, place]);
});

test('shows a birth in a place that has the name of someone alive', () => {
  const birth = 'Born in Eva Alta, Northtown, and not at home.';
  const places = [{ fact: LifeFact.BIRTH, label: 'Birth', place: 'Eva Alta, Northtown' }];
  const open = guestPerson('grandfather', { birth, places });
  expect(open).toMatchObject({ birth, places });
  expect(
    guestPerson('grandfather', { birth: `${birth} Eva told it.`, places })?.birth,
  ).toBeUndefined();
  expect(guestPerson('grandfather', { birth })?.birth).toBeUndefined();
});

test('hides the marriage of the dead whom only the living partner names', () => {
  const changes = { marriage: '1952', relationships: [] };
  expect(guestPerson('grandfather', changes)).not.toHaveProperty('marriage');
  expect(guestPerson('grandfather', changes, widowlessFamily)?.marriage).toBe('1952');
});

const relationships = [
  {
    date: '1948',
    documentIds: ['marriage', 'closed'],
    end: 'She died in 1949',
    kind: RelationshipKind.SPOUSE,
    name: 'Zilda Lago',
  },
  { end: 'He died in 1999', kind: RelationshipKind.SPOUSE, partnerId: 'grandmother' },
];

test('hides every marriage of the dead while a partner is alive', () => {
  const closed = [spouseOf('grandmother')];
  expect(guestPerson('grandfather', { relationships })?.relationships).toStrictEqual(closed);
  expect(guestPerson('aunt', { relationships })?.relationships).toStrictEqual(closed);
});

test('shows the marriages of the dead with only the open documents', () => {
  const family = {
    ...withPerson(
      'grandfather',
      { relationships },
      withPerson('grandmother', { isDeceased: true }),
    ),
    documents: [sampleDocument({}), sampleDocument({ id: 'closed', ownerIds: ['aunt'] })],
  };
  const grandfather = guestFamily(family).people.find(({ id }) => id === 'grandfather');
  expect(grandfather?.relationships.map(({ documentIds }) => documentIds)).toStrictEqual([
    ['marriage'],
    undefined,
  ]);
});

test('hides the marriages when one of them names someone alive', () => {
  const named = [{ kind: RelationshipKind.SPOUSE, name: 'Zilda Lago', note: 'Told by Beto' }];
  const changes = { relationships: named };
  const person = guestPerson('grandfather', changes, widowlessFamily);
  expect(person?.relationships).toStrictEqual([]);
  expect(person).toHaveProperty('hasClosedMarriages', true);
});

test('hides the marriage of the dead with someone alive', () => {
  const changes = {
    marriage: '1950',
    relationships: [{ end: '1960', kind: RelationshipKind.SPOUSE, partnerId: 'aunt' }],
  };
  const person = guestPerson('grandfather', changes, widowlessFamily);
  expect(person?.relationships).toStrictEqual([spouseOf('aunt')]);
  expect(person).toHaveProperty('hasClosedMarriages', true);
  expect(person).not.toHaveProperty('marriage');
});

test('keeps on the map only the places that the guest reads about', () => {
  const place = { fromText: '', inText: '', name: 'North', position: [0, 0] } as const;
  const places = { east: { ...place, name: 'East' }, north: place };
  const homes = new Map([
    ['aunt', { places: [{ label: 'Home', place: 'East' }] }],
    ['grandfather', { places: [{ label: 'Home', place: 'North' }], relationships: [] }],
  ]);
  const people = widowlessFamily.people.map((person) =>
    Object.assign(structuredClone(person), homes.get(person.id)),
  );
  expect(Object.keys(guestFamily({ ...sampleFamily, people, places }).places)).toStrictEqual([
    'north',
  ]);
});

test('keeps an ended marriage of the dead only when nobody in it is alive', () => {
  const changes = {
    isMotherUndisclosed: true,
    relationships: [formerSpouseOf('grandfather'), formerSpouseOf('aunt')],
  };
  expect(guestPerson('grandfather', changes)).toMatchObject({
    isMotherUndisclosed: true,
    relationships: [formerSpouseOf('grandfather'), spouseOf('aunt')],
  });
  expect(guestPerson('aunt', changes)?.relationships).toStrictEqual([
    spouseOf('grandfather'),
    spouseOf('aunt'),
  ]);
});

test('leaves out the sources, the updates, and who reviews the tree', () => {
  const family = guestFamily({
    ...sampleFamily,
    hypotheses: [
      { ...clue, bodyHtml: 'Gil had a brother', id: 'open' },
      { ...clue, bodyHtml: 'Beto remembers it', id: 'closed' },
    ],
    indexRecords: [
      { ...sampleIndexRecord, id: 'told', title: 'Papers of Beto' },
      { ...sampleIndexRecord, id: 'living', ownerIds: ['child'] },
      sampleIndexRecord,
    ],
  });
  expect(family).toMatchObject({
    indexRecords: [sampleIndexRecord],
    isGuest: true,
    reviewerName: '',
    updateText: '',
  });
  expect(family.hypotheses.map(({ id }) => id)).toStrictEqual(['open']);
});

test('tells how sure a sibling is only when nobody there is alive', () => {
  const siblingProof = Proof.PROBABLE;
  const deceased = guestPerson(
    'grandfather',
    { siblingProof, siblings: ['grandmother'] },
    withPerson('grandmother', { isDeceased: true }),
  );
  expect(deceased).toMatchObject({ siblingProof });
  const besideLiving = guestPerson('grandfather', { siblingProof, siblings: ['aunt'] });
  expect(besideLiving).not.toHaveProperty('siblingProof');
});

function guestDiscoveries(changes: Partial<Discovery>, generation = 3): ReadonlyArray<Discovery> {
  const discovery = {
    documentIds: ['marriage', 'closed'],
    id: 'job',
    label: 'Job',
    personIds: ['grandfather'],
    text: 'Gil sold bread',
    title: 'Gil Lago',
    topic: DiscoveryTopic.WORK,
    ...changes,
  };
  const family = {
    ...withPerson('grandfather', { generation }),
    discoveries: [discovery],
    documents: [sampleDocument({}), sampleDocument({ id: 'closed', ownerIds: ['aunt'] })],
  };
  return guestFamily(family).discoveries ?? [];
}

test('keeps a discovery about the dead without its closed documents', () =>
  expect(guestDiscoveries({}).map(({ documentIds }) => documentIds)).toStrictEqual([['marriage']]));

test.each([
  { changes: { personIds: ['aunt'] }, name: 'about someone alive' },
  { changes: { text: 'Told by Beto' }, name: 'that names someone alive' },
  { changes: { text: 'Friend of Zulmira' }, name: 'that names a stranger near the living' },
])('hides a discovery $name', ({ changes }) => expect(guestDiscoveries(changes)).toStrictEqual([]));

test('names the people of old documents', () =>
  expect(guestDiscoveries({ text: 'Friend of Zulmira' }, ANCIENT_GENERATION)).toHaveLength(1));

test('hides a remark that names someone alive or a stranger near them', () => {
  const remark = { record: RecordName.OLDEST_BIRTH, subjectId: 'grandfather' };
  const { recordRemarks } = guestFamily({
    ...sampleFamily,
    recordRemarks: [
      { ...remark, text: 'Gil sold bread' },
      { ...remark, warning: 'Told by Beto' },
      { ...remark, text: 'Friend of Zulmira' },
    ],
  });
  expect(recordRemarks).toStrictEqual([{ ...remark, text: 'Gil sold bread' }]);
});

test('keeps the godparents and the sources a guest may see', () => {
  const documents = [sampleDocument({}), sampleDocument({ id: 'closed', ownerIds: ['aunt'] })];
  const page = { address: 'https://books.test/2', text: 'Book' };
  const family = withPerson('grandfather', {
    factSources: { birth: ['marriage', 'closed', page.address], death: ['closed'] },
    generation: ANCIENT_GENERATION,
    godchildren: [{ name: ALIVE_NAME }],
    godparents: [{ personId: 'aunt' }, { name: 'Rui Porto' }],
    sources: ['Book'],
  });
  const guest = guestFamily({
    ...family,
    documents,
    sourcePages: [page, { address: 'https://books.test/3', text: 'Unused' }],
  });
  const grandfather = guest.people.find(({ id }) => id === 'grandfather');
  expect(grandfather?.godparents).toStrictEqual([{ name: 'Rui Porto' }]);
  expect(grandfather?.godchildren).toBeUndefined();
  expect(grandfather?.factSources).toStrictEqual({ birth: ['marriage', page.address] });
  expect(guest.sourcePages).toStrictEqual([page]);
});
