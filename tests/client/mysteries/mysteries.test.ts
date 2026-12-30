import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family, Hypothesis, Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { agentPrompt } from '#source/client/mysteries/agent-prompt';
import { GapKind } from '#source/client/mysteries/gap-kind';
import { isStillWaiting, mysteries, mysteryFor } from '#source/client/mysteries/mysteries';
import { routeText } from '#source/client/mysteries/mystery-question';
import { MysterySection } from '#source/client/mysteries/mystery-section';
import { RecordKind, RecordOffice } from '#source/client/mysteries/record-kinds';
import { mysteriesTexts } from '#source/client/texts/mysteries-texts';
import { mysteryFamily, mysteryHypothesis } from '#tests/support/mystery-family';
import { sampleDocument } from '#tests/support/scene-family';

const SENT_AT = '2026-01-02T00:00:00Z';
const LATER = '2026-01-03T00:00:00Z';

beforeEach(() => {
  setFamily(mysteryFamily());
});

afterEach(() => {
  vi.useRealTimers();
});

function show(changes: Partial<Person>, more: Partial<Family> = {}): void {
  setFamily({ ...mysteryFamily(changes), ...more });
}

function gapsNow(): ReadonlyArray<string> {
  return (mysteryFor('grandfather')?.gaps ?? []).map(
    ({ isUnproven, kind }) => `${kind}${isUnproven ? ' unproven' : ''}`,
  );
}

function routesOf(id: string): ReadonlyArray<string> {
  return (mysteryFor(id)?.routes ?? []).map((route) => {
    const { from = 0, to = 0 } = route.period ?? {};
    return `${route.kind} ${route.office} ${route.place} ${String(from)}-${String(to)}`;
  });
}

test('asks only about people who have died, the closest ancestors first', () => {
  const ids = mysteries().map(({ id }) => id);
  expect(ids).toStrictEqual(['grandfather', 'elder', 'cousin', 'alone']);
});

test('puts each question in its section', () => {
  const sections = mysteries().map(({ section }) => section);
  expect(sections).toStrictEqual([
    MysterySection.FACTS,
    MysterySection.PARENTS,
    MysterySection.UNKNOWN,
    MysterySection.HYPOTHESES,
  ]);
});

test('lets a question go when the proof enters the tree', () => {
  show({
    birth: '01/02/1900, Porto/SP',
    birthProof: Proof.CERTIFICATE,
    death: '01/02/1960, Porto/SP',
    deathProof: Proof.ORIGINAL,
    marriage: '01/02/1925, Porto/SP',
    marriageProof: Proof.CERTIFICATE,
  });
  expect(mysteries().map(({ id }) => id)).not.toContain('grandfather');
  expect(mysteryFor('grandfather')?.question).toBe(mysteriesTexts.anythingElse('Gil Lago Filho'));
});

test.each([
  [{ father: '', mother: '' }, GapKind.PARENTS],
  [{ father: '' }, GapKind.FATHER],
  [{ mother: '' }, GapKind.MOTHER],
  [{ parentageProof: Proof.BOOK }, `${GapKind.PARENTAGE} unproven`],
  [{ isMotherUndisclosed: true, mother: '' }, GapKind.BIRTH],
])('starts from the parents in %o', (changes, first) => {
  show(changes);
  expect(gapsNow().at(0)).toBe(first);
});

test('tells a date to prove from a date to find', () => {
  show({ birth: '01/02/1900', marriage: '01/02/1925' });
  expect(gapsNow()).toStrictEqual([
    `${GapKind.BIRTH} unproven`,
    `${GapKind.MARRIAGE} unproven`,
    GapKind.DEATH,
  ]);
});

test('looks where and when the family lived', () => {
  vi.useFakeTimers({ now: new Date(LATER) });
  show({ death: 'Antes de 01/02/1950' });
  expect(routesOf('grandfather')).toStrictEqual([
    `${RecordKind.BIRTH} ${RecordOffice.CHURCH} Porto/SP 1880-1884`,
    `${RecordKind.MARRIAGE} ${RecordOffice.BOTH} Porto/SP 1890-1905`,
    `${RecordKind.DEATH} ${RecordOffice.BOTH} Porto/SP 1905-1950`,
  ]);
  expect(routesOf('elder')).toStrictEqual([
    `${RecordKind.BIRTH} ${RecordOffice.CHURCH} Porto/SP 1830-1868`,
    `${RecordKind.MARRIAGE} ${RecordOffice.CHURCH} Porto/SP 1865-1884`,
    `${RecordKind.DEATH} ${RecordOffice.BOTH} Porto/SP 1880-1963`,
  ]);
});

test('reads the birth of a child who may name the grandparents', () => {
  const child = { birth: '01/02/1905, Vila/SP', isDeceased: true };
  setFamily(mysteryFamily({ father: '', mother: '' }, child));
  expect(routesOf('grandfather').at(0)).toBe(
    `${RecordKind.CHILD_BIRTH} ${RecordOffice.BOTH} Vila/SP 1905-1905`,
  );
  const document = { ...sampleDocument, kind: mysteriesTexts.birthDocument, personId: 'father' };
  setFamily({ ...mysteryFamily({ father: '', mother: '' }, child), documents: [document] });
  expect(routesOf('grandfather').join(' ')).not.toContain(RecordKind.CHILD_BIRTH);
});

test('knows the known collections of a place, and says when it is a guess', () => {
  const texts = mysteryFor('elder')?.routes.map((route) => routeText(route));
  expect(texts?.at(0)?.collections).toBe('Shelf 7');
  expect(texts?.at(0)?.where).toContain('Porto/SP (');
});

test('uses the wedding when no child tells the time', () => {
  vi.useFakeTimers({ now: new Date(LATER) });
  setFamily(mysteryFamily({ birth: '', marriage: '01/02/1925, Lisboa, Portugal' }, { father: '' }));
  expect(routesOf('grandfather')).toStrictEqual([
    `${RecordKind.BIRTH} ${RecordOffice.BOTH} Porto/SP 1885-1909`,
    `${RecordKind.DEATH} ${RecordOffice.BOTH} Porto/SP 0-0`,
  ]);
});

test('keeps every hypothesis, with its person or alone', () => {
  expect(mysteryFor('grandfather')?.hypotheses.map(({ id }) => id)).toStrictEqual(['tied']);
  expect(mysteryFor('alone')?.question).toBe('Who was Rui?');
  expect(mysteryFor('father')).toBeNull();
  expect(mysteryFor('stranger')).toBeNull();
});

test('finds the person of an older research name', () => {
  expect(mysteryFor('old-branch')?.id).toBe('elder');
});

test.each([
  [{ personId: 'elder' }, false],
  [{ documentId: 'book' }, true],
  [{ hypothesisId: 'tied' }, true],
  [{}, true],
])('waits until the tree tells the news in %o', (subject, isWaiting) => {
  show(
    {},
    {
      documents: [sampleDocument],
      updates: [{ createdAt: LATER, id: 'news', title: 'News', ...subject }],
    },
  );
  expect(isStillWaiting('elder', SENT_AT)).toBe(isWaiting);
  expect(isStillWaiting('elder', LATER)).toBe(true);
});

test('writes a whole prompt without anyone who is alive', () => {
  const secret: Hypothesis = { ...mysteryHypothesis, bodyHtml: 'Beto knows', id: 'secret' };
  show(
    { notes: ['Gil was a baker.', 'Beto told it.'] },
    { documents: [sampleDocument], hypotheses: [mysteryHypothesis, secret] },
  );
  const [prompt] = mysteries().map((mystery) => agentPrompt(mystery));
  expect(prompt).toContain('Gil Lago Filho');
  expect(prompt).toContain('[Clue] Was he a baker? Seen in a list');
  expect(prompt).toContain('- Gil was a baker.');
  expect(prompt).toContain('Sample book. Sample shelf. https://www.familysearch.org/sample');
  expect(prompt).not.toContain('Beto');
});
