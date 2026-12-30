import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import {
  birthLabel,
  factHtml,
  factSource,
  parentageHtml,
  proofText,
} from '#source/client/panel/facts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => {
  setFamily(sampleFamily);
  vi.stubGlobal('document', { documentElement: null });
  vi.stubGlobal('getComputedStyle', () => ({
    getPropertyValue: (name: string): string => ` ${name} `,
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each([
  ['Vila do Lago', '', panelCopy.birthplace],
  ['Vila do Lago (livro 3)', '', panelCopy.birthplace],
  ['Vila do Lago', 'n. ~1900', panelCopy.birth],
  ['Por volta de 1900', '', panelCopy.birth],
  ['', '', panelCopy.birth],
])('labels the birth text %s with the short date %s', (birth, shortBirth, label) => {
  expect(birthLabel({ ...personOf('child'), birth, shortBirth })).toBe(label);
});

test('shows where a fact comes from', () => {
  const text = '02/03/2001 (caderno <1>)';
  expect(factHtml({ source: null, text })).toBe(
    '02/03/2001<div class="origin">Caderno &lt;1&gt;</div>',
  );
  expect(factHtml({ placesHtml: '<i></i>', source: Proof.INDEXED, text })).toBe(
    '02/03/2001<i></i><div class="origin"><span class="fact-dot" style="background:--warning"></span><span>Caderno &lt;1&gt;</span></div>',
  );
  expect(factHtml({ source: null, text: '02/03/2001' })).toBe('02/03/2001');
  expect(factHtml({ source: Proof.FAMILY, text: '1999' })).toContain(panelCopy.proofFamily);
  expect(factHtml({ placesHtml: '<i></i>', source: Proof.FAMILY, text: '' })).toBe('<i></i>');
});

test('knows the proof of a fact', () => {
  const person = { ...personOf('child'), proof: Proof.DOCUMENT };
  expect(factSource(person, LifeFact.BIRTH)).toBeNull();
  expect(factSource({ ...person, birthProof: Proof.INDEXED }, LifeFact.BIRTH)).toBe(Proof.INDEXED);
  expect(factSource({ ...person, death: 'Informada em 1999' }, LifeFact.DEATH)).toBe(Proof.FAMILY);
});

test('keeps a text with a second note whole', () => {
  const text = 'Vila (livro 1), conforme o caderno (livro 2)';
  expect(factHtml({ source: null, text })).toBe(text);
});

test('says how the parents are known only when there is one', () => {
  expect(parentageHtml(personOf('companion'))).toBe('');
  expect(parentageHtml(personOf('child'))).toContain('Filiação: informado pela família');
  expect(parentageHtml({ ...personOf('child'), parentageProof: Proof.BOOK })).toContain(
    'Filiação: livro de genealogia',
  );
});

test.each([
  [Proof.BOOK, '--text-faint', panelCopy.proofBook],
  [Proof.CERTIFICATE, '--success', panelCopy.proofCertificate],
  [Proof.DOCUMENT, '--text-faint', panelCopy.proofFamily],
  [Proof.FAMILY, '--text-faint', panelCopy.proofFamily],
  [Proof.INDEXED, '--warning', panelCopy.proofIndexed],
  [Proof.ORIGINAL, '--success', panelCopy.proofOriginal],
  [Proof.PROBABLE, '--warning', panelCopy.proofProbable],
])('colors and names the proof %s', (proof, color, text) => {
  expect(proofColor(proof)).toBe(color);
  expect(proofText(proof)).toBe(text);
});
