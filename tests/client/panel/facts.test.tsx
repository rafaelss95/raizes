import { cleanup, render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import type { Fact } from '#source/client/panel/facts';
import type { FactPlace } from '#source/client/panel/place-lines';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { proofColor } from '#source/client/family/proof-color';
import { FactOrigins, FactText } from '#source/client/features/person-sheet/fact-text';
import {
  birthLabel,
  factOf,
  factSource,
  factWithOrigin,
  proofText,
} from '#source/client/panel/facts';
import { factPlace } from '#source/client/panel/place-lines';
import { panelCopy } from '#source/client/texts/panel-texts';
import { buttonNamed, buttonsNamed } from '#tests/client/windows/served-screen';
import { sampleRecord } from '#tests/support/sample-document';
import { sampleFamily } from '#tests/support/sample-family';

beforeEach(() => setFamily(sampleFamily));

function originsOf(content: Parameters<typeof factOf>[1]): string {
  cleanup();
  render(<FactOrigins origins={factOf(panelCopy.birth, content).origins} />);
  return document.body.textContent;
}

function valueOf({ value }: Fact): string {
  cleanup();
  render(<FactText value={value} />);
  return document.body.textContent;
}

function placeIn(isProbable: boolean): FactPlace {
  return factPlace(
    [{ isProbable, label: panelCopy.birth, place: 'Porto, Brasil' }],
    panelCopy.birth,
  );
}

test.each([
  ['Vila do Lago', '', panelCopy.birthplace],
  ['Vila do Lago (livro 3)', '', panelCopy.birthplace],
  ['Vila do Lago', 'n. ~1900', panelCopy.birth],
  ['Por volta de 1900', '', panelCopy.birth],
  ['', '', panelCopy.birth],
])('labels the birth text %s with the short date %s', (birth, shortBirth, label) =>
  expect(birthLabel({ ...personOf('child'), birth, shortBirth })).toBe(label),
);

test('shows where a fact comes from', () => {
  const text = '02/03/2001 (caderno <1>)';
  const told = factOf(panelCopy.birth, { source: null, text });
  expect(told).toMatchObject({ label: panelCopy.birth, note: 'Caderno <1>', text: '02/03/2001' });
  expect(valueOf(told)).toBe('02/03/2001');
  expect(originsOf({ source: null, text })).toBe('Caderno <1>');
  expect(screen.queryByTestId('fact-dot')).not.toBeInTheDocument();
  const indexed = factOf(panelCopy.birth, { place: placeIn(false), source: Proof.INDEXED, text });
  expect(indexed.text).toBe('02/03/2001, Porto, Brasil');
  expect(valueOf(indexed)).toBe('02/03/2001, Porto, Brasil');
  expect(originsOf({ source: Proof.INDEXED, text })).toBe('Caderno <1>');
  expect(screen.getByTestId('fact-dot')).toBeInTheDocument();
  expect(originsOf({ source: null, text: '02/03/2001' })).toBe('');
  expect(originsOf({ source: Proof.FAMILY, text: '1999' })).toContain(panelCopy.proofFamily);
  expect(originsOf({ source: Proof.FAMILY, text: '' })).toBe('');
});

test('knows the proof of a fact', () => {
  const person = { ...personOf('child'), proof: Proof.DOCUMENT };
  expect(factSource(person, LifeFact.BIRTH)).toBeNull();
  expect(factSource({ ...person, birthProof: Proof.INDEXED }, LifeFact.BIRTH)).toBe(Proof.INDEXED);
  expect(factSource({ ...person, death: 'Informada em 1999' }, LifeFact.DEATH)).toBe(Proof.FAMILY);
});

test('keeps a text with a second note whole', () => {
  const text = 'Vila (livro 1), conforme o caderno (livro 2)';
  expect(valueOf(factOf(panelCopy.birth, { source: null, text }))).toBe(text);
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
  const told = { source: null, sources: ['baptism'] };
  originsOf({ ...told, text: '1901 (batismo)' });
  expect(buttonNamed('Batismo')).toBeVisible();
  originsOf({ ...told, text: '1901' });
  expect(buttonNamed('Baptism of Ana, 1901')).toBeVisible();
  const several = { source: null, sources: ['baptism', 'https://books.test'] };
  expect(originsOf({ ...several, text: '1901 (batismo e livro)' })).toContain('Batismo e livro');
  expect(buttonsNamed(/Batismo e livro/u)).toStrictEqual([]);
  expect(buttonNamed('Baptism of Ana, 1901')).toBeVisible();
  expect(screen.getByRole('link')).toHaveAttribute('href', 'https://books.test');
});

test('joins the origin to the note that the fact already has', () => {
  const fact = factOf(panelCopy.birth, { place: placeIn(true), source: null, text: '1901' });
  const told = '1901, Porto, Brasil (provável; informado pela família)';
  const noted = factWithOrigin(fact, Proof.FAMILY);
  expect(noted.text).toBe(told);
  expect(valueOf(noted)).toBe(told);
  const later = factOf(panelCopy.birth, {
    after: ', à noite',
    place: placeIn(true),
    source: null,
    text: '1901',
  });
  expect(valueOf(factWithOrigin(later, Proof.FAMILY))).toBe(
    '1901, Porto, Brasil (provável), à noite (informado pela família)',
  );
  expect(factWithOrigin(fact, Proof.PROBABLE)).toStrictEqual(fact);
});
