import { beforeEach, expect, test } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { marriagesOf } from '#source/client/family/marriages';
import { originsHtml } from '#source/client/panel/fact-markup';
import { marriageFacts, marriageLines } from '#source/client/panel/marriage-lines';
import { marriageListTexts } from '#source/client/texts/marriage-list-texts';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const TAG_PATTERN = /<[^>]*>/gu;
const relationships = [
  {
    date: '02/03/1948',
    documentIds: ['book'],
    end: 'She died in 1949.',
    kind: RelationshipKind.SPOUSE,
    name: 'Zilda & Lago',
    note: 'The name is hard to read.',
    place: 'Porto, SP, Brasil',
    proof: Proof.ORIGINAL,
  },
  { kind: RelationshipKind.SPOUSE, otherChildren: ['Yara'], partnerId: 'grandmother' },
];
const changesById: Readonly<Record<string, Partial<Person>>> = { grandfather: { relationships } };

beforeEach(() =>
  setFamily({
    ...sceneFamily,
    documents: [sampleDocument],
    people: sceneFamily.people.map((person) =>
      Object.assign(structuredClone(person), changesById[person.id]),
    ),
  }),
);

function textsOf(html: string): string {
  return html.replaceAll(TAG_PATTERN, '|').replaceAll(/\|+/gu, '|');
}

test('writes who has no page as plain text, with the record to open', () => {
  const [first = ''] = marriageLines(marriagesOf(personOf('grandfather')));
  expect(textsOf(first)).toBe(
    '|1º casamento, 1948|Zilda &amp; Lago|02/03/1948, |Porto/SP|Como terminou: she died in 1949.|Filhos: nenhum conhecido|The name is hard to read.|',
  );
  const facts = marriageFacts(marriagesOf(personOf('grandfather')));
  expect(facts.at(0)?.label).toBe('1º casamento, 1948');
  expect(facts.map((fact) => originsHtml(fact)).join('')).toContain('data-document="book"');
  expect(first).not.toContain('data-go-to');
});

test('writes a partner of the tree as a way to the page', () => {
  const [, second = ''] = marriageLines(marriagesOf(personOf('grandfather')));
  expect(second).toContain('data-go-to="grandmother"');
  expect(textsOf(second)).toContain(
    '|Data não identificada|Como terminou: com a morte de Gil, em 03/04/1999.|Filhos|?|Beto Lago|Também nos documentos: Yara|',
  );
});

test('says nothing about an end that nobody knows', () => {
  const people = sceneFamily.people.map((person) => ({ ...person, isDeceased: true }));
  const family = { ...sceneFamily, people };
  setFamily({
    ...family,
    people: people.map((person) =>
      Object.assign(structuredClone(person), changesById[person.id], { death: '' }),
    ),
  });
  const marriages = marriagesOf(personOf('grandfather'));
  expect(marriages.map(({ end }) => end)).toContain(marriageListTexts.unknownEnd);
  expect(marriageLines(marriages).join('')).not.toContain('não se sabe');
});
