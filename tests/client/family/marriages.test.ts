import { beforeEach, expect, test, vi } from 'vitest';
import type { Family, Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof, RelationshipKind } from '#source/client/family/family-types';
import {
  childrenOutsideMarriages,
  marriagesOf,
  marriagesOutsideList,
  marriagesOutsideTree,
} from '#source/client/family/marriages';
import { marriageListTexts, withoutChildrenText } from '#source/client/texts/marriage-list-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { companionOf, spouseOf } from '#tests/support/relationships';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

const FIRST_PLACE = 'Vila do Lago, SP, Brasil';
const FIRST_YEAR = 1950;
const LATER_YEAR = 1960;
const unlisted = {
  date: '1948',
  documentIds: ['record'],
  end: 'He was a widower by 1950.',
  kind: RelationshipKind.SPOUSE,
  name: 'Zulmira Vale',
  otherChildren: ['Yara, married in 1970'],
  place: FIRST_PLACE,
  proof: Proof.PROBABLE,
};
const withUnlisted = { relationships: [unlisted, spouseOf('grandmother')] };

beforeEach(() => setFamily(sampleFamily));

function familyWith(
  changes: Readonly<Record<string, Partial<Person>>>,
  rest: Partial<Family> = {},
): Family {
  const people = sampleFamily.people.map((person) =>
    Object.assign(structuredClone(person), changes[person.id]),
  );
  return { ...sampleFamily, people, ...rest };
}

test('lists the partners in order, with how each marriage ended and its children', () => {
  const [first, second] = marriagesOf(personOf('father'));
  expect(first).toMatchObject({
    childIds: ['child'],
    end: marriageListTexts.endedBySeparation,
    label: marriageListTexts.order(1),
    partnerId: 'mother',
  });
  expect(second).toMatchObject({
    childIds: ['half'],
    end: null,
    label: '2º casamento',
    partnerId: 'stepmother',
    partnerWord: null,
  });
});

test('lists nothing for a single marriage', () => {
  expect(marriagesOf(personOf('grandfather'))).toStrictEqual([]);
  expect(marriagesOf(personOf('child'))).toStrictEqual([]);
});

test('lists a single marriage with someone outside the tree, without a number', () => {
  setFamily(familyWith({ child: { relationships: [unlisted] } }));
  expect(marriagesOf(personOf('child'))).toMatchObject([
    { label: `${panelCopy.marriage}, 1948 (${marriageListTexts.probable})`, name: unlisted.name },
  ]);
});

test('puts who has no page in the list, with the doubt about the date', () => {
  const marriage = '05/06/1950, Porto/SP';
  setFamily(
    familyWith({
      grandfather: { marriage, marriageProof: Proof.ORIGINAL, ...withUnlisted },
      grandmother: { marriage },
    }),
  );
  const [first, second] = marriagesOf(personOf('grandfather'));
  expect(first).toMatchObject({
    documentIds: ['record'],
    end: unlisted.end,
    label: '1º casamento, 1948 (provável)',
    name: 'Zulmira Vale',
    partnerId: null,
    places: [
      { fact: LifeFact.MARRIAGE, isProbable: true, label: panelCopy.marriage, place: FIRST_PLACE },
    ],
  });
  expect(second).toMatchObject({
    childIds: ['father'],
    label: '2º casamento, 1950',
    proof: Proof.ORIGINAL,
    text: marriage,
  });
});

test('sorts by year only when every year is known', () => {
  const later = { date: '01/02/1960', kind: RelationshipKind.SPOUSE, name: 'Zulmira Vale' };
  const changes = { marriage: '05/06/1950', relationships: [later, spouseOf('grandmother')] };
  setFamily(familyWith({ grandfather: changes }));
  expect(marriagesOf(personOf('grandfather')).map(({ year }) => year)).toStrictEqual([
    FIRST_YEAR,
    LATER_YEAR,
  ]);
  setFamily(familyWith({ grandfather: { ...changes, marriage: 'Porto' } }));
  expect(marriagesOf(personOf('grandfather')).map(({ year }) => year)).toStrictEqual([
    LATER_YEAR,
    null,
  ]);
});

test.each([
  [{ grandmother: { isDeceased: true } }, marriageListTexts.unknownEnd],
  [
    { grandmother: { death: '09/08/1990, Porto', isDeceased: true } },
    marriageListTexts.endedByDeath('Helena', '09/08/1990'),
  ],
  [{}, marriageListTexts.endedByDeath('Gil', '03/04/1999')],
  [{ grandfather: { shortDeath: '1999' } }, marriageListTexts.unknownEnd],
  [{ grandfather: { isDeceased: false } }, null],
])('tells how a marriage ended only by what is known: %j', (changes, end) => {
  const { grandfather = {}, ...others }: Readonly<Record<string, Partial<Person>>> = changes;
  setFamily(familyWith({ ...others, grandfather: { ...grandfather, ...withUnlisted } }));
  expect(marriagesOf(personOf('grandfather')).at(-1)?.end).toBe(end);
});

test.each([
  [RelationshipKind.FORMER_SPOUSE, marriageListTexts.endedBySeparation],
  [RelationshipKind.SPOUSE, marriageListTexts.unknownEnd],
])('tells how a marriage with no written end finished outside the tree: %s', (kind, end) => {
  const outside = { kind, name: 'Zulmira Vale' };
  setFamily(familyWith({ grandfather: { relationships: [outside, spouseOf('grandmother')] } }));
  expect(marriagesOf(personOf('grandfather')).at(0)?.end).toBe(end);
});

test('tells no children only when the record says so', () => {
  const unlistedChildless = { ...unlisted, isChildless: true };
  setFamily(
    familyWith({ grandfather: { relationships: [unlistedChildless, spouseOf('grandmother')] } }),
  );
  const marriage = marriagesOf(personOf('grandfather')).find(({ name }) => name === 'Zulmira Vale');
  expect(marriage?.isChildless).toBe(true);
  expect(withoutChildrenText(true)).not.toBe(withoutChildrenText(false));
});

test('leaves a union without a number', () => {
  setFamily(
    familyWith({
      father: { relationships: [...personOf('father').relationships, companionOf('aunt')] },
    }),
  );
  expect(marriagesOf(personOf('father')).map(({ label }) => label)).toStrictEqual([
    '1º casamento',
    '2º casamento',
    marriageListTexts.union,
  ]);
});

test('finds the record of a couple', () => {
  const record = {
    address: '',
    id: 'wedding',
    kind: panelCopy.marriage,
    location: '',
    modernText: '',
    ownerIds: ['father', 'mother'],
    passages: [],
    people: [],
    sheets: [],
    thumbnail: '',
    title: '',
    year: '',
  };
  setFamily(
    familyWith(
      {},
      { documents: [record, { ...record, id: 'other', ownerIds: ['aunt', 'mother'] }] },
    ),
  );
  expect(marriagesOf(personOf('father')).map(({ documentIds }) => documentIds)).toStrictEqual([
    ['wedding'],
    [],
  ]);
});

test('looks at the documents of the family once, however many couples ask', () => {
  const read = vi.fn<() => void>();
  const wedding = {
    ...sampleRecord({ kind: panelCopy.marriage }),
    get ownerIds(): ReadonlyArray<string> {
      read();
      return [];
    },
  };
  setFamily(familyWith({ grandfather: withUnlisted }, { documents: [wedding] }));
  expect(marriagesOf(personOf('grandfather'))).not.toStrictEqual([]);
  expect(read.mock.calls).not.toStrictEqual([]);
  read.mockClear();
  expect(marriagesOf(personOf('grandfather'))).not.toStrictEqual([]);
  expect(read).not.toHaveBeenCalled();
});

test('keeps the children of no listed marriage', () => {
  const person = { ...personOf('father'), children: ['child', 'half', 'aunt'] };
  expect(childrenOutsideMarriages(person, marriagesOf(person))).toStrictEqual(['aunt']);
});

test('drops the marriage with someone who left the tree', () => {
  setFamily(familyWith({ grandfather: { relationships: [unlisted, spouseOf('gone')] } }));
  const partners = marriagesOf(personOf('grandfather')).map(({ partnerId }) => partnerId);
  expect(partners).toStrictEqual([null, 'grandmother']);
  expect(marriagesOutsideTree(personOf('grandfather'))).toStrictEqual([unlisted]);
});

test('tells a guest nothing about a marriage with someone alive', () => {
  setFamily(familyWith({ grandfather: withUnlisted }, { isGuest: true }));
  expect(marriagesOf(personOf('grandfather'))).toStrictEqual([]);
  expect(marriagesOf(personOf('father'))).toStrictEqual([]);
  setFamily(
    familyWith({ grandfather: withUnlisted, grandmother: { isDeceased: true } }, { isGuest: true }),
  );
  expect(marriagesOf(personOf('grandfather'))).not.toStrictEqual([]);
});

test('builds no list for a guest when the server closed the marriages', () => {
  const dead = { isDeceased: true };
  const everyone = { child: dead, father: dead, half: dead, mother: dead, stepmother: dead };
  setFamily(familyWith(everyone, { isGuest: true }));
  expect(marriagesOf(personOf('father'))).not.toStrictEqual([]);
  const father = { ...dead, hasClosedMarriages: true };
  setFamily(familyWith({ ...everyone, father }, { isGuest: true }));
  expect(marriagesOf(personOf('father'))).toStrictEqual([]);
});

test('keeps a marriage of the file that matches no partner', () => {
  const text = '1970, Porto/SP';
  const details = [{ fact: LifeFact.LATER_MARRIAGE, label: 'Later marriage', text }];
  setFamily(familyWith({ father: { details } }));
  const father = personOf('father');
  expect(marriagesOutsideList(father, marriagesOf(father))).toMatchObject([{ text }]);
  expect(marriagesOutsideList(father, [])).toStrictEqual([]);
  setFamily(familyWith({ father: { details }, stepmother: { details } }));
  const shared = personOf('father');
  expect(marriagesOutsideList(shared, marriagesOf(shared))).toStrictEqual([]);
});
