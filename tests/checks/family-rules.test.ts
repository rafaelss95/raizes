import { expect, test } from 'vitest';
import type { Discovery, Person } from '#source/client/family/family-types';
import { familyProblems } from '#source/checks/family-rules';
import { DiscoveryTopic, Proof } from '#source/client/family/family-types';
import { familyWith } from '#tests/support/linked-family';

const place = { isProbable: true, label: 'Home', place: 'Porto' };

function problemsWith(child: Partial<Person>): ReadonlyArray<string> {
  return familyProblems(familyWith({ child }));
}

test('refuses probable parents and places without a reason, and names nobody', () => {
  expect(problemsWith({ parentageProof: Proof.PROBABLE, places: [place] })).toStrictEqual([
    'Person 1 of the family data has probable parents without a reason',
    'Person 1 of the family data has a probable place without a reason',
  ]);
});

test('refuses a confirmed parent who is not a parent', () => {
  expect(problemsWith({ familyParent: 'aunt' })).toStrictEqual([
    'Person 1 of the family data has a family parent who is no parent',
  ]);
  expect(problemsWith({ familyParent: 'mother' })).toStrictEqual([]);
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

test('takes what tells its reason', () => {
  const notes = ['Os pais são prováveis. Só um indício.'];
  const places = [{ ...place, reason: 'Só um indício.' }];
  expect(problemsWith({ notes, parentageProof: Proof.PROBABLE, places })).toStrictEqual([]);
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

test('accepts the nickname of someone alive in the tree', () => {
  const topic = DiscoveryTopic.NICKNAME;
  expect(discoveryProblems({ personIds: ['child'], topic })).toStrictEqual([]);
  expect(discoveryProblems({ personIds: ['nobody'], topic })).toStrictEqual([
    'Discovery 1 of the family data is about someone who is not a deceased person of the tree',
  ]);
});

test('refuses a crime without a document', () => {
  expect(discoveryProblems({ topic: DiscoveryTopic.CRIME })).toStrictEqual([
    'Discovery 1 of the family data needs a person and a document',
  ]);
});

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
