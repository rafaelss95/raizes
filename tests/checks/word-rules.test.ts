import { expect, test } from 'vitest';
import type { StoredFamily } from '#source/family-file/stored-family';
import { wordProblems } from '#source/checks/word-rules';
import { DiscoveryTopic } from '#source/client/family/family-types';
import { wordRuleTexts } from '#source/client/texts/word-rule-texts';
import { sampleRecord } from '#tests/support/sample-document';
import { scriptFiles } from '#tests/support/script-files';
import { storedFamilyWith, storedPerson } from '#tests/support/stored-family';

const DEATH_PROBLEM = 'says that someone died with the word the family does not use';
const EM_DASH_CODE_POINT = 8212;
const OLD_PROBLEM = 'has a word of old papers; write it in the words of today';
const TEXTS_FOLDER = 'source/client/texts/';
const readers: ReadonlySet<string> = new Set([
  `${TEXTS_FOLDER}limit-texts.ts`,
  `${TEXTS_FOLDER}word-rule-texts.ts`,
]);
const discovery = {
  documentIds: [],
  id: 'one',
  label: '',
  personIds: ['start'],
  title: 'A trip',
  topic: DiscoveryTopic.LIFE,
};

function noteProblems(note: string): ReadonlyArray<string> {
  return problemsWith({ people: [storedPerson('start', { notes: [note] })] });
}

function problemsWith(changes: Partial<StoredFamily>): ReadonlyArray<string> {
  return wordProblems(JSON.stringify(storedFamilyWith(changes)));
}

function tellerWith(birth: string): ReadonlyArray<string> {
  return problemsWith({ people: [storedPerson('start', { birth, name: 'Ana Lago' })] });
}

function textsWithDeath(): ReadonlyArray<string> {
  return scriptFiles().flatMap(({ path, text }) =>
    path.startsWith(TEXTS_FOLDER) && !readers.has(path) && wordRuleTexts.deathPattern.test(text)
      ? [path]
      : [],
  );
}

test('says in every text of the site that someone "faleceu"', () =>
  expect(textsWithDeath()).toStrictEqual([]));

test('takes plain words, old words inside quotes, and a closed file', () => {
  expect(noteProblems('Nasceu em Lago e faleceu em 1900.')).toStrictEqual([]);
  expect(noteProblems('O papel diz "morreu na freguesia do Lago".')).toStrictEqual([]);
  expect(wordProblems('closed')).toStrictEqual([]);
});

test.each([
  ['Morreu em 1900.', DEATH_PROBLEM],
  ['Era natural de Lago.', OLD_PROBLEM],
  ['Morava na freguesia do Lago.', OLD_PROBLEM],
  [`Lago ${String.fromCodePoint(EM_DASH_CODE_POINT)} 1900.`, 'has an em dash'],
])('refuses the note "%s"', (note, problem) =>
  expect(noteProblems(note)).toStrictEqual([`The person 1 of the family data ${problem}`]),
);

test('reads the documents, the hypotheses, the discoveries, and the news too', () => {
  const text = 'Morreu em 1900.';
  const problems = problemsWith({
    discoveries: [{ ...discovery, text: `${text} {person:start}` }],
    documents: [sampleRecord({ modernText: text })],
    hypotheses: [{ bodyHtml: `<p>${text}</p>`, id: 'clue', isClue: true, title: '' }],
    updates: [{ createdAt: '2026-01-01T12:00:00Z', detail: text, id: 'news', title: '' }],
  });
  expect(problems).toStrictEqual(
    ['discovery', 'document', 'hypothesis', 'update'].map(
      (subject) => `The ${subject} 1 of the family data ${DEATH_PROBLEM}`,
    ),
  );
});

test('refuses the name of who told a fact as plain text', () => {
  expect(tellerWith('1950 (informado por Ana Lago)')).toStrictEqual([
    'Person 1 of the family data writes who told a fact; use {person:<id>}',
  ]);
  expect(tellerWith('1950 (informado por {person:start})')).toStrictEqual([]);
  expect(tellerWith('1950 (informado por Rui Vale)')).toStrictEqual([]);
});

test('refuses a discovery without the full name of everyone in it', () => {
  const people = [storedPerson('start', { name: 'Ana Lago' })];
  const discoveryWith = (text: string): ReadonlyArray<string> =>
    problemsWith({ discoveries: [{ ...discovery, text }], people });
  expect(discoveryWith('Ana viajou.')).toStrictEqual([
    'Discovery 1 of the family data does not say the full name of everyone',
  ]);
  expect(discoveryWith('Ana Lago viajou.')).toStrictEqual([]);
  expect(discoveryWith('{person:start} viajou.')).toStrictEqual([]);
});
