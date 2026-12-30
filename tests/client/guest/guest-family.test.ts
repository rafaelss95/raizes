import { expect, test } from 'vitest';
import type { FamilyDocument, Person } from '#source/client/family/family-types';
import { guestFamily } from '#source/client/guest/guest-family';
import { sampleFamily } from '#tests/support/sample-family';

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

function withPerson(id: string, changes: Partial<Person>): typeof sampleFamily {
  const people = sampleFamily.people.map((person) =>
    person.id === id ? { ...person, ...changes } : person,
  );
  return { ...sampleFamily, people };
}

function guestPerson(id: string, changes: Partial<Person>): Person | undefined {
  return guestFamily(withPerson(id, changes)).people.find((person) => person.id === id);
}

function sampleDocument(changes: Partial<FamilyDocument>): FamilyDocument {
  return {
    address: 'marriage',
    id: 'marriage',
    kind: 'Marriage',
    location: 'North',
    modernText: 'Gil got married',
    passages: [],
    people: [],
    personId: 'grandfather',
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
    partner: 'companion',
    proof: 'family',
    sex: 'female',
    shortBirth: '',
    siblings: ['mother'],
    spouses: [],
  });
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
  { count: 0, document: { personId: 'aunt' }, name: 'of someone alive' },
  { count: 0, document: { people: ['grandfather', 'aunt'] }, name: 'with someone alive' },
  { count: 0, document: { partnerId: 'grandmother' }, name: 'with a partner who is alive' },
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

test('hides the way to a closed document, and the places of a marriage with someone alive', () => {
  const closed = 'https://example.test/ark:/61903/3:1:AAA-1';
  const { hypotheses, people, sourceLinks } = guestFamily({
    ...withPerson('grandfather', {
      links: [
        { address: `${closed}?cc=1`, title: 'Record' },
        { address: 'https://example.test/open', title: 'Page' },
      ],
      places: [{ label: 'Marriage', place: 'North' }],
    }),
    documents: [sampleDocument({ address: closed, id: 'closed', personId: 'aunt' })],
    hypotheses: [{ ...clue, bodyHtml: `Gil. <a class="x" href="${closed}">Record</a>` }],
    sourceLinks: [{ address: closed, id: 'record', site: 'Site', title: 'Record' }],
  });
  const grandfather = people.find(({ id }) => id === 'grandfather');
  expect(grandfather?.links.map(({ title }) => title)).toStrictEqual(['Page']);
  expect(grandfather?.places).toStrictEqual([]);
  expect(hypotheses.map(({ bodyHtml }) => bodyHtml)).toStrictEqual(['Gil.']);
  expect(sourceLinks).toStrictEqual([]);
});

test('leaves out the sources, the updates, and who reviews the tree', () => {
  const family = guestFamily({
    ...sampleFamily,
    hypotheses: [
      { ...clue, bodyHtml: 'Gil had a brother', id: 'open' },
      { ...clue, bodyHtml: 'Beto remembers it', id: 'closed' },
    ],
    sourceGroups: [{ items: [], title: 'Papers' }],
    sourceLinks: [
      { address: 'https://example.test', id: 'papers', site: 'Site', title: 'Papers of Beto' },
    ],
  });
  expect(family).toMatchObject({
    isGuest: true,
    reviewerName: '',
    sourceGroups: [],
    sourceLinks: [],
    updateText: '',
  });
  expect(family.hypotheses.map(({ id }) => id)).toStrictEqual(['open']);
});
