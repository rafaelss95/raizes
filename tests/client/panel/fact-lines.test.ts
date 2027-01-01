import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '#source/client/family/family-types';
import { personOf, setFamily } from '#source/client/family/family-store';
import { LifeFact, Proof } from '#source/client/family/family-types';
import { factLines, isToldInFact } from '#source/client/panel/fact-lines';
import { panelCopy } from '#source/client/texts/panel-texts';
import { inStateText } from '#source/client/texts/state-texts';
import { sampleFamily } from '#tests/support/sample-family';
import { sampleDocument } from '#tests/support/scene-family';
import { twinFamily } from '#tests/support/twin-family';

const LAKE = 'Vila do Lago, SP, Brasil';
const TAG_PATTERN = /<[^>]*>/gu;

beforeEach(() => {
  setFamily(sampleFamily);
  vi.stubGlobal('document', { documentElement: null });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name: string): string => name }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function linesOf(changes: Partial<Person>): ReadonlyArray<string> {
  const person = { ...personOf('child'), proof: Proof.DOCUMENT, shortBirth: '', ...changes };
  return factLines(person).map((line) =>
    line.replaceAll('</div><div', '</div>|<div').replaceAll(TAG_PATTERN, ''),
  );
}

test('writes each fact with its place once, after the date', () => {
  const lines = linesOf({
    baptism: '03/03/1900, Matriz, Vila do Lago/SP, nº 2',
    birth: '02/03/1900, Vila do Lago/SP (livro 1)',
    death: '04/05/1980, Bosque/SP; sepultado em Vila do Lago/SP (livro 3)',
    details: [{ fact: LifeFact.LATER_MARRIAGE, label: 'x', text: '1950, Bosque/SP (livro 2)' }],
    marriage: '1925, Vila do Lago/SP',
    places: [
      { fact: LifeFact.BIRTH, label: panelCopy.birth, place: LAKE },
      { fact: LifeFact.BAPTISM, label: panelCopy.baptism, place: LAKE },
      { fact: LifeFact.MARRIAGE, label: panelCopy.marriage, place: LAKE },
      {
        fact: LifeFact.LATER_MARRIAGE,
        label: panelCopy.laterMarriage,
        place: 'Bosque, SP, Brasil',
      },
      { fact: LifeFact.DEATH, label: panelCopy.death, place: 'Bosque, SP, Brasil' },
      { fact: LifeFact.BURIAL, label: panelCopy.burial, place: `Cemitério Velho, ${LAKE}` },
      { label: 'Casa', place: 'Serra, SP, Brasil' },
    ],
  });
  expect(lines).toStrictEqual([
    `${panelCopy.birth}|02/03/1900, Vila do Lago/SP`,
    `${panelCopy.baptism}|03/03/1900, Matriz, Vila do Lago/SP, nº 2`,
    `${panelCopy.marriage}|1925, Vila do Lago/SP`,
    `${panelCopy.laterMarriage}|1950, Bosque/SP`,
    `${panelCopy.death}|04/05/1980, Bosque/SP`,
    `${panelCopy.burial}|Cemitério Velho, Vila do Lago/SP`,
  ]);
});

test('names a birthplace apart from a known birth date', () => {
  const places = [{ fact: LifeFact.BIRTH, label: panelCopy.birthplace, place: 'Bahia, Brasil' }];
  expect(linesOf({ birth: 'Natural da Bahia (livro 1)', places })).toStrictEqual([
    `${panelCopy.birthplace}|Na Bahia (cidade não identificada)`,
  ]);
  expect(linesOf({ places })).toStrictEqual([
    `${panelCopy.birthplace}|Na Bahia (cidade não identificada)`,
  ]);
  expect(linesOf({ birth: 'Natural da Bahia, nascida em 1896', places })).toStrictEqual([
    `${panelCopy.birth}|Nascida em 1896, na Bahia (cidade não identificada)`,
  ]);
});

test('keeps what is unknown and what is only probable', () => {
  expect(linesOf({ isDeceased: true, registry: 'Aninha' })).toStrictEqual([
    `${panelCopy.registry}|Aninha`,
    `${panelCopy.birth}|${panelCopy.unknownDate}`,
    `${panelCopy.death}|${panelCopy.unknownDate}`,
  ]);
  const baptism = { fact: LifeFact.BAPTISM, label: panelCopy.baptism, place: LAKE };
  expect(linesOf({ places: [{ ...baptism, isProbable: true }] })).toStrictEqual([
    `${panelCopy.birth}|${panelCopy.unknownDate}`,
    `${panelCopy.baptism}|Vila do Lago/SP (provável)`,
  ]);
});

test('knows which details a fact already tells', () => {
  const told = Object.values(LifeFact).filter((fact) =>
    isToldInFact({ ...personOf('child'), marriage: '1950' }, { fact, label: '', text: '' }),
  );
  expect(told.toSorted()).toStrictEqual([
    LifeFact.BAPTISM,
    LifeFact.BURIAL,
    LifeFact.LATER_MARRIAGE,
  ]);
  expect(isToldInFact(personOf('child'), { fact: LifeFact.MARRIAGE, label: '', text: '' })).toBe(
    true,
  );
  expect(isToldInFact(personOf('child'), { label: '', text: '' })).toBe(false);
});

test('names the document that first names who has no date, even with an empty death', () => {
  setFamily({ ...sampleFamily, documents: [sampleDocument] });
  const undated = { ...personOf('grandfather'), shortBirth: '' };
  const cited = `${panelCopy.firstMention}|Citado em 1900`;
  expect(linesOf({ ...undated, shortDeath: '' })).toContain(cited);
  expect(linesOf({ ...undated, shortDeath: '1850' })).not.toContain(cited);
});

test('tells that the birthplace comes from the twin', () => {
  setFamily(twinFamily());
  const [birth] = linesOf({ birth: '02/03/2001' });
  expect(birth).toContain(inStateText('Paraíba'));
  expect(birth).toContain('como o irmão gêmeo');
});

test('tells where a fact without a document comes from', () => {
  const lines = linesOf({
    birth: '02/03/1900 (informado por Ana)',
    death: '1980, Bosque/SP',
    deathProof: Proof.BOOK,
    marriage: '04/05/1925 (certidão)',
    marriageProof: Proof.CERTIFICATE,
  });
  expect(lines).toStrictEqual([
    `${panelCopy.birth}|02/03/1900 (informado pela família)`,
    `${panelCopy.marriage}|04/05/1925`,
    `${panelCopy.death}|1980, Bosque/SP (segundo livro de genealogia)`,
  ]);
});
