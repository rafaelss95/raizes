import { expect, test } from 'vitest';
import type { Discovery, Person } from '#source/client/family/family-types';
import { familyProblems } from '#source/checks/family-rules';
import { DiscoveryTopic, Evidence, Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

const place = { isProbable: true, label: 'Home', place: 'Porto' };

function problemsWith(child: Partial<Person>): ReadonlyArray<string> {
  return familyProblems(familyWith({ child }));
}

test('refuses probable parents and places without a reason, and names nobody', () =>
  expect(problemsWith({ parentageProof: Proof.PROBABLE, places: [place] })).toStrictEqual([
    'Person 1 of the family data has probable parents without a reason',
    'Person 1 of the family data has probable parents without the kind of evidence',
    'Person 1 of the family data has a probable place without a reason',
  ]));

test('refuses a confirmed parent who is not a parent', () => {
  expect(problemsWith({ familyParent: 'aunt' })).toStrictEqual([
    'Person 1 of the family data has a family parent who is no parent',
  ]);
  expect(problemsWith({ familyParent: 'mother' })).toStrictEqual([]);
});

test('refuses a stronger parent who is no parent or is not stronger', () => {
  const problems = [
    'Person 1 of the family data has a stronger parent who is no parent, or is not stronger',
  ];
  const parentageEvidence = Evidence.PAPERS;
  const strongerParent = { evidence: Evidence.MATCH, id: 'mother' };
  expect(problemsWith({ parentageEvidence, strongerParent })).toStrictEqual([]);
  expect(
    problemsWith({ parentageEvidence, strongerParent: { ...strongerParent, id: 'aunt' } }),
  ).toStrictEqual(problems);
  expect(
    problemsWith({
      parentageEvidence,
      strongerParent: { ...strongerParent, evidence: Evidence.BOOK },
    }),
  ).toStrictEqual(problems);
  expect(problemsWith({ parentageEvidence: Evidence.COPY, strongerParent })).toStrictEqual(
    problems,
  );
});

test('takes a parent in a document as stronger, but never as the weaker kind', () => {
  const notes = ['Os pais são muito prováveis. Um indício.'];
  const strongerParent = { evidence: Evidence.DOCUMENT, id: 'mother' };
  const parents = { notes, parentageProof: Proof.PROBABLE };
  expect(
    problemsWith({ ...parents, parentageEvidence: Evidence.MATCH, strongerParent }),
  ).toStrictEqual([]);
  expect(problemsWith({ ...parents, parentageEvidence: Evidence.DOCUMENT })).toStrictEqual([
    'Person 1 of the family data has probable parents without the kind of evidence',
  ]);
});

test('refuses a text that names a person or a document that does not exist', () => {
  expect(problemsWith({ sources: ['{person:nobody}'] })).toStrictEqual([
    'The family data names a person or a document that does not exist',
  ]);
  expect(problemsWith({ sources: ['{person:child}'] })).toStrictEqual([]);
});

test('refuses a probable sibling without a reason', () => {
  const siblingProof = Proof.PROBABLE;
  expect(problemsWith({ siblingProof })).toStrictEqual([
    'Person 1 of the family data has a probable sibling without a reason',
  ]);
  const notes = ['O parentesco com Eva é provável. Só um indício.'];
  expect(problemsWith({ notes, siblingProof })).toStrictEqual([]);
});

test('refuses a kind of evidence that no longer puts anyone on the tree', () => {
  const notes = ['Os pais são prováveis. Só o nome combina.'];
  const person: Partial<Person> = { notes, parentageProof: Proof.PROBABLE };
  Reflect.set(person, 'parentageEvidence', 'name');
  expect(problemsWith(person)).toStrictEqual([
    'Person 1 of the family data has probable parents without the kind of evidence',
  ]);
});

test('takes what tells its reason', () => {
  const notes = ['Os pais são prováveis. Só um indício.'];
  const places = [{ ...place, reason: 'Só um indício.' }];
  const parents = { parentageEvidence: Evidence.BOOK, parentageProof: Proof.PROBABLE };
  expect(problemsWith({ notes, places, ...parents })).toStrictEqual([]);
  expect(problemsWith({})).toStrictEqual([]);
});

test('refuses a note that opens with a kinship the sheet shows', () => {
  const name = 'Ana Souza';
  const problems = ['Person 1 of the family data has a note that repeats a kinship'];
  expect(problemsWith({ name, notes: ['Pai de Ana. Era padeiro.'] })).toStrictEqual(problems);
  expect(problemsWith({ name, notes: ['Avó materna de Ana, no batismo.'] })).toStrictEqual(
    problems,
  );
  expect(problemsWith({ name, notes: ['Pai de Zulmira.', 'No batismo de Ana.'] })).toStrictEqual(
    [],
  );
});

function discoveryProblems(changes: Partial<Discovery>): ReadonlyArray<string> {
  const discovery = {
    documentIds: [],
    id: 'job',
    label: 'Job',
    personIds: [],
    text: 'Baked bread',
    title: 'Baker',
    topic: DiscoveryTopic.WORK,
    ...changes,
  };
  return familyProblems({ ...familyWith({}), discoveries: [discovery] });
}

test('refuses a discovery about someone alive or about an unknown document', () => {
  expect(discoveryProblems({})).toStrictEqual([]);
  expect(discoveryProblems({ documentIds: ['nowhere'], personIds: ['child'] })).toStrictEqual([
    'Discovery 1 of the family data is about someone who is not a deceased person of the tree',
    'Discovery 1 of the family data has an unknown document',
  ]);
});

test('refuses a crime without a document', () =>
  expect(discoveryProblems({ topic: DiscoveryTopic.CRIME })).toStrictEqual([
    'Discovery 1 of the family data needs a person and a document',
  ]));

test.each(['Certo: tem batismo.', 'Era padeiro. Falta: o batismo.', 'Em dúvida: o nome.'])(
  'refuses the label in the text %s',
  (note) => {
    const problems = ['The person 1 of the family data has a text with a label'];
    expect(problemsWith({ notes: [note] })).toStrictEqual(problems);
    expect(problemsWith({ searchHint: note })).toStrictEqual(problems);
    expect(problemsWith({ places: [{ ...place, reason: note }] })).toStrictEqual(problems);
  },
);

test('takes a colon inside a sentence', () => {
  const notes = ['Teve dois filhos e deixou escrito: "Sou de Porto." Falta o batismo.'];
  expect(problemsWith({ notes })).toStrictEqual([]);
});

test('refuses the label in the account and in the warning of a discovery', () => {
  const problems = ['The discovery 1 of the family data has a text with a label'];
  expect(discoveryProblems({ account: 'Padeiros: os dois irmãos' })).toStrictEqual(problems);
  expect(discoveryProblems({ warning: 'Provável: só um livro diz' })).toStrictEqual(problems);
});

test('refuses a person without a link to the start person', () => {
  const family = familyWith({ aunt: { siblings: [] }, mother: { siblings: [] } });
  expect(familyProblems(family)).toStrictEqual([
    'Person 6 of the family data has no link to the start person',
    'Person 7 of the family data has no link to the start person',
  ]);
});
