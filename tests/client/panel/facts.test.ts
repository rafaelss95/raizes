import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import {
  FactField,
  birthLabel,
  factHtml,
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
  const person = { ...personOf('child'), birth: '02/03/2001 (caderno <1>)', proof: Proof.DOCUMENT };
  expect(factHtml(person, FactField.BIRTH)).toBe(
    '02/03/2001<div class="origin">Caderno &lt;1&gt;</div>',
  );
  expect(factHtml({ ...person, birthProof: Proof.INDEXED }, FactField.BIRTH)).toBe(
    '02/03/2001<div class="origin"><span class="fact-dot" style="background:--warning"></span><span>Caderno &lt;1&gt;</span></div>',
  );
  expect(factHtml({ ...person, birth: '02/03/2001' }, FactField.BIRTH)).toBe('02/03/2001');
  expect(factHtml({ ...person, death: 'Informada em 1999' }, FactField.DEATH)).toContain(
    panelCopy.proofFamily,
  );
});

test('keeps a text with a second note whole', () => {
  const text = 'Vila (livro 1), conforme o caderno (livro 2)';
  expect(
    factHtml({ ...personOf('child'), birth: text, proof: Proof.DOCUMENT }, FactField.BIRTH),
  ).toBe(text);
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
])('colors and names the proof %s', (proof, color, text) => {
  expect(proofColor(proof)).toBe(color);
  expect(proofText(proof)).toBe(text);
});
