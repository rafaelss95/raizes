import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import { birthLabel, factHtml, factSource, proofText } from '#source/client/panel/facts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { sampleRecord } from '#tests/support/sample-document';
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
    '02/03/2001<div class="origin"><span>Caderno &lt;1&gt;</span></div>',
  );
  expect(factHtml({ placesHtml: '<i></i>', source: Proof.INDEXED, text })).toBe(
    '02/03/2001<i></i><div class="origin"><span class="fact-dot" style="background:var(--warning)"></span><span>Caderno &lt;1&gt;</span></div>',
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

test.each([
  [Proof.BOOK, 'var(--text-faint)', panelCopy.proofBook],
  [Proof.CERTIFICATE, 'var(--success)', panelCopy.proofCertificate],
  [Proof.DOCUMENT, 'var(--text-faint)', panelCopy.proofDocument],
  [Proof.FAMILY, 'var(--text-faint)', panelCopy.proofFamily],
  [Proof.INDEXED, 'var(--warning)', panelCopy.proofIndexed],
  [Proof.ORIGINAL, 'var(--success)', panelCopy.proofOriginal],
  [Proof.PROBABLE, 'var(--warning)', panelCopy.proofProbable],
])('colors and names the proof %s', (proof, color, text) => {
  expect(proofColor(proof)).toBe(color);
  expect(proofText(proof)).toBe(text);
});

test('opens the record of a fact from the words that tell it', () => {
  setFamily({ ...sampleFamily, documents: [sampleRecord()] });
  const link = '<button class="source-link" type="button" data-document="baptism">';
  const told = { source: null, sources: ['baptism'] };
  expect(factHtml({ ...told, text: '1901 (batismo)' })).toContain(`${link}Batismo</button>`);
  expect(factHtml({ ...told, text: '1901' })).toContain(`${link}Baptism of Ana, 1901</button>`);
  const several = { source: null, sources: ['baptism', 'https://books.test'] };
  const html = factHtml({ ...several, text: '1901 (batismo e livro)' });
  expect(html).toContain('<span>Batismo e livro</span>');
  expect(html).toContain(`${link}Baptism of Ana, 1901</button>`);
  expect(html).toContain('href="https://books.test"');
});
