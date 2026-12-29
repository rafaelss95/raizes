import { beforeEach, expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { cousinExplanation, kinshipSentence } from '#source/client/kinship-dialog/kinship-sentence';
import { wideFamily } from '#tests/support/wide-family';

beforeEach(() => {
  setFamily(wideFamily);
  setViewer(null);
});

test.each([
  ['cousin', null, 'Fausto Duna é primo de 1º grau de Alma Rocha'],
  ['cousin', 'line-1', 'Fausto Duna é seu primo de 1º grau'],
  ['cousin-of-father', null, 'Celina Prado é prima de 2º grau de Alma Rocha'],
  ['cousin-of-father', 'line-2', 'Celina Prado é prima de 2º grau de Alma Rocha'],
  ['cousin-of-father', 'line-1', 'Celina Prado é sua prima de 2º grau'],
  ['cousin-of-father', 'cousin-of-father', 'Você é prima de 2º grau de Alma Rocha'],
  ['aunt', 'line-1', 'Elza Prado é sua tia'],
])('tells the degree of %s to the viewer %s', (id, viewer, sentence) => {
  setViewer(viewer);
  expect(kinshipSentence(id, 'line-1')).toBe(sentence);
});

test.each([
  ['cousin-of-father', null, 'É prima de 1º grau de Caio, pai de Alma'],
  ['cousin-of-father', 'line-1', 'É prima de 1º grau de Caio, seu pai'],
  ['cousin-of-father', 'line-2', 'É sua prima de 1º grau, e você é pai de Alma'],
  ['cousin-of-father', 'cousin-of-father', 'Você é prima de 1º grau de Caio, pai de Alma'],
  ['cousin-child', null, 'É filho de Fausto, primo de 1º grau de Alma'],
  ['cousin-child', 'line-1', 'É filho de Fausto, seu primo de 1º grau'],
  ['cousin-child', 'cousin', 'É seu filho, e você é primo de 1º grau de Alma'],
  ['second-cousin', null, 'É filha de Celina, prima de 1º grau de Caio, pai de Alma'],
  ['second-cousin', 'line-1', 'É filha de Celina, prima de 1º grau de Caio, seu pai'],
  ['second-cousin', 'line-2', 'É filha de Celina, sua prima de 1º grau, e você é pai de Alma'],
  [
    'second-cousin',
    'cousin-of-father',
    'É sua filha, e você é prima de 1º grau de Caio, pai de Alma',
  ],
])('explains whose cousin %s is to the viewer %s', (id, viewer, explanation) => {
  setViewer(viewer);
  expect(cousinExplanation(id, 'line-1')).toBe(explanation);
});

test.each(['cousin', 'aunt', 'line-2', 'brother', 'first-child', 'spouse'])(
  'explains nothing about %s',
  (id) => {
    expect(cousinExplanation(id, 'line-1')).toBeNull();
  },
);
