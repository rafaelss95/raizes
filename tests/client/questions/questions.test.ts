import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Family, Hypothesis, Person } from '#source/client/family/family-types';
import { setFamily } from '#source/client/family/family-store';
import { Proof, SubjectKind } from '#source/client/family/family-types';
import { agentPrompt } from '#source/client/questions/agent-prompt';
import { GapKind } from '#source/client/questions/gap-kind';
import { QuestionSection } from '#source/client/questions/question-section';
import { routeText } from '#source/client/questions/question-title';
import {
  isStillWaiting,
  questions,
  questionFor,
  questionSteps,
} from '#source/client/questions/questions';
import { RecordKind, RecordOffice } from '#source/client/questions/record-kinds';
import { questionsTexts, parentageQuestionText } from '#source/client/texts/questions-texts';
import { questionFamily, questionHypothesis } from '#tests/support/question-family';
import { sampleDocument } from '#tests/support/scene-family';

const SENT_AT = '2026-01-02T00:00:00Z';
const LATER = '2026-01-03T00:00:00Z';

beforeEach(() => setFamily(questionFamily()));

afterEach(() => {
  vi.useRealTimers();
});

function show(changes: Partial<Person>, more: Partial<Family> = {}): void {
  setFamily({ ...questionFamily(changes), ...more });
}

function gapsNow(): ReadonlyArray<string> {
  return (questionFor('grandfather')?.gaps ?? []).map(
    ({ isUnproven, kind }) => `${kind}${isUnproven ? ' unproven' : ''}`,
  );
}

function routesOf(id: string): ReadonlyArray<string> {
  return (questionFor(id)?.routes ?? []).map((route) => {
    const { from = 0, to = 0 } = route.period ?? {};
    return `${route.kind} ${route.office} ${route.place} ${String(from)}-${String(to)}`;
  });
}

test('asks only about people who have died, the closest ancestors first', () => {
  const ids = questions().map(({ id }) => id);
  expect(ids).toStrictEqual(['grandfather', 'elder', 'cousin', 'alone']);
});

test('works out one person at a time before the window opens', () => {
  const steps = questionSteps();
  const readPeople = questionFamily().people.length;
  expect(steps.length).toBeGreaterThan(readPeople);
  for (const step of steps) {
    step();
  }
  const prepared = questions();
  const [first] = prepared;
  expect(questionFor('grandfather')).toBe(first);
  expect(questions()).toBe(prepared);
});

test('puts each question in its section', () => {
  const sections = questions().map(({ section }) => section);
  expect(sections).toStrictEqual([
    QuestionSection.FACTS,
    QuestionSection.PARENTS,
    QuestionSection.UNKNOWN,
    QuestionSection.HYPOTHESES,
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
  expect(questions().map(({ id }) => id)).not.toContain('grandfather');
  expect(questionFor('grandfather')?.title).toBe(questionsTexts.anythingElse('Gil Lago Filho'));
});

test.each([
  [{ father: '', mother: '' }, GapKind.PARENTS],
  [{ father: '' }, GapKind.FATHER],
  [{ mother: '' }, GapKind.MOTHER],
  [{ parentageProof: Proof.BOOK }, `${GapKind.PARENTAGE} unproven`],
  [{ parentageProof: Proof.PROBABLE }, `${GapKind.PARENTAGE} unproven`],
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

test.each([
  ['01/02/1905, Vila/SP', RecordOffice.BOTH, questionsTexts.birth],
  ['01/02/1870, Vila/SP', RecordOffice.CHURCH, questionsTexts.baptism],
])(
  'reads the record of a child born in %s, who may name the grandparents',
  (birth, office, kind) => {
    const family = questionFamily({ father: '', mother: '' }, { birth, isDeceased: true });
    setFamily(family);
    expect(routesOf('grandfather').join(' ')).toContain(
      `${RecordKind.CHILD_BIRTH} ${office} Vila/SP`,
    );
    setFamily({ ...family, documents: [{ ...sampleDocument, kind, ownerIds: ['father'] }] });
    expect(routesOf('grandfather').join(' ')).not.toContain(RecordKind.CHILD_BIRTH);
  },
);

test('takes a baptism as the record of a birth that both offices kept', () => {
  const child = { birth: '01/02/1905, Vila/SP', isDeceased: true };
  const documents = [{ ...sampleDocument, kind: questionsTexts.baptism, ownerIds: ['father'] }];
  setFamily({ ...questionFamily({ father: '', mother: '' }, child), documents });
  expect(routesOf('grandfather').join(' ')).not.toContain(RecordKind.CHILD_BIRTH);
});

test('widens a year of death that is not exact', () => {
  show({ shortDeath: '~1950' });
  expect(routesOf('grandfather').join(' ')).toContain('1948-1952');
});

test('does not name a parent who is alive', () => {
  show({ parentageProof: Proof.BOOK });
  const title = questionFor('grandfather')?.title;
  expect(title).toBe(parentageQuestionText('Gil Lago Filho', '', ''));
});

test('does not ask a guest about a marriage that the page hides', () => {
  setFamily({ ...questionFamily(), isGuest: true });
  expect(gapsNow()).not.toContain(GapKind.MARRIAGE);
});

test('knows the known collections of a place, and says when it is a guess', () => {
  const texts = questionFor('elder')?.routes.map((route) => routeText(route));
  expect(texts?.at(0)?.collections).toBe('Shelf 7');
  expect(texts?.at(0)?.where).toContain('Porto/SP (');
});

test('uses the wedding when no child tells the time', () => {
  vi.useFakeTimers({ now: new Date(LATER) });
  setFamily(
    questionFamily({ birth: '', marriage: '01/02/1925, Lisboa, Portugal' }, { father: '' }),
  );
  expect(routesOf('grandfather')).toStrictEqual([
    `${RecordKind.MARRIAGE} ${RecordOffice.BOTH} Porto/SP 1925-1925`,
    `${RecordKind.BIRTH} ${RecordOffice.BOTH} Porto/SP 1885-1909`,
    `${RecordKind.DEATH} ${RecordOffice.BOTH} Porto/SP 1925-2004`,
  ]);
});

test('keeps every hypothesis, with its person or alone', () => {
  expect(questionFor('grandfather')?.hypotheses.map(({ id }) => id)).toStrictEqual(['tied']);
  expect(questionFor('alone')?.title).toBe('Who was Rui?');
  expect(questionFor('father')).toBeNull();
  expect(questionFor('stranger')).toBeNull();
});

test('finds the person that a hypothesis was tied to later', () => {
  expect(questionFor('tied')?.id).toBe('grandfather');
  const personIds = ['father', 'elder'];
  show({}, { hypotheses: [{ ...questionHypothesis, id: 'late', personIds }] });
  expect(questionFor('late')?.id).toBe('elder');
});

test('finds the person of an older research name', () =>
  expect(questionFor('old-branch')?.id).toBe('elder'));

test.each([
  [{ subject: { id: 'elder', kind: SubjectKind.PERSON } }, false],
  [{ subject: { id: 'book', kind: SubjectKind.DOCUMENT } }, true],
  [{ subject: { id: 'wedding', kind: SubjectKind.DOCUMENT } }, false],
  [{ subject: { id: 'tied', kind: SubjectKind.HYPOTHESIS } }, true],
  [{}, true],
])('waits until the tree tells the news in %o', (news, isWaiting) => {
  show(
    {},
    {
      documents: [sampleDocument, { ...sampleDocument, id: 'wedding', ownerIds: ['elder'] }],
      updates: [{ createdAt: LATER, id: 'news', title: 'News', ...news }],
    },
  );
  expect(isStillWaiting('elder', SENT_AT)).toBe(isWaiting);
  expect(isStillWaiting('elder', LATER)).toBe(true);
});

test.each([
  { subject: { id: 'alone', kind: SubjectKind.HYPOTHESIS } },
  { subject: { id: 'father', kind: SubjectKind.PERSON } },
])('lets go what was found for a hypothesis after the news in %o', (news) => {
  const alone = { ...questionHypothesis, id: 'alone', personIds: ['father'] };
  const updates = [{ createdAt: LATER, id: 'news', title: 'News', ...news }];
  show({}, { hypotheses: [alone], updates });
  expect(isStillWaiting('alone', SENT_AT)).toBe(false);
});

test('writes a whole prompt without anyone who is alive', () => {
  const secret: Hypothesis = { ...questionHypothesis, bodyHtml: 'Beto knows', id: 'secret' };
  show(
    { notes: ['Gil was a baker.', 'Beto told it.'], searchHint: 'The books of Porto.' },
    { documents: [sampleDocument], hypotheses: [questionHypothesis, secret] },
  );
  const [prompt] = questions().map((question) => agentPrompt(question));
  expect(prompt).toContain('Gil Lago Filho');
  expect(prompt).toContain('[Clue] Was he a baker? Seen in a list');
  expect(prompt).toContain('- Gil was a baker.');
  expect(prompt).toContain('- The books of Porto.');
  expect(prompt).toContain('Sample book. Sample shelf. https://www.familysearch.org/sample');
  expect(prompt).toContain('- The books of Porto.');
  expect(prompt).not.toContain('Beto');
});
