import { expect, test } from 'vitest';
import type { Family } from '#source/client/family/family-types';
import { referenceProblems } from '#source/checks/reference-rules';
import { RelationshipKind, SubjectKind } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';
import { sampleRecord } from '#tests/support/sample-document';

const CREATED_AT = '2026-03-04T12:00:00Z';
const news = { createdAt: CREATED_AT, id: 'news', title: 'News' };
const lake = { fromText: 'de Lago', inText: 'em Lago', name: 'Lago', position: [0, 0] as const };
const hypothesis = { badge: '', bodyHtml: '', branch: '', id: 'clue', isClue: true, title: 'Clue' };

function problemsWith(changes: Partial<Family>): ReadonlyArray<string> {
  return referenceProblems({ ...familyWith({}), ...changes });
}

test('takes a family where every id exists once', () =>
  expect(
    problemsWith({
      documents: [sampleRecord({ ownerIds: ['aunt'], people: ['child'] })],
      hypotheses: [{ ...hypothesis, personIds: ['child'] }],
      people: familyWith({ child: { origin: { placeId: 'lake' } } }).people,
      places: { lake, shore: { ...lake, insideOf: 'lake' } },
      updates: [
        { ...news, subject: { id: 'baptism', kind: SubjectKind.DOCUMENT } },
        { ...news, id: 'levels', subject: { id: CREATED_AT, kind: SubjectKind.LEVELS } },
        { ...news, id: 'plain' },
      ],
    }),
  ).toStrictEqual([]));

test('refuses two pieces of news with the same id, which would be read together', () =>
  expect(problemsWith({ updates: [news, news] })).toStrictEqual([
    'Item 2 of updates in the family data has the same id twice',
  ]));

test.each<[string, Partial<Family>]>([
  ['documents', { documents: [sampleRecord({ ownerIds: ['nobody'] })] }],
  ['hypotheses', { hypotheses: [{ ...hypothesis, personIds: ['nobody'] }] }],
  ['meetings', { meetings: [{ father: 'father', mother: 'mother', placeId: 'nowhere' }] }],
  ['people', { people: familyWith({ child: { father: 'nobody' } }).people }],
  ['people', { people: familyWith({ child: { origin: { placeId: 'nowhere' } } }).people }],
  [
    'people',
    {
      people: familyWith({
        child: {
          relationships: [
            { documentIds: ['nothing'], kind: RelationshipKind.SPOUSE, partnerId: 'aunt' },
          ],
        },
      }).people,
    },
  ],
  ['places', { places: { shore: { ...lake, insideOf: 'nowhere' } } }],
  ['updates', { updates: [{ ...news, subject: { id: 'nobody', kind: SubjectKind.PERSON } }] }],
])('refuses an unknown id in %s, and names nobody', (name, changes) =>
  expect(problemsWith(changes)).toStrictEqual([
    `Item 1 of ${name} in the family data has an id that does not exist`,
  ]),
);
