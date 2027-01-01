import { expect, test } from 'vitest';
import { LifeFact } from '#source/client/family/family-types';
import { plainHtml } from '#source/client/page/plain-html';
import { placesHtml } from '#source/client/panel/place-lines';

const LINK_PATTERN = /class="place"/gu;
const lived = ['Areia, PB, Brasil', 'Olinda, PE, Brasil'].map((place) => ({
  label: 'Onde morou',
  place,
}));
const home = { label: 'Residência', place: 'Natal, RN, Brasil' };

test('says once the label that several places share, and keeps the others apart', () => {
  const html = placesHtml([home, ...lived], 'Locais');
  expect(plainHtml(html)).toBe('Residência: Natal/RN Onde morou: Areia/PB Olinda/PE');
  expect(html.match(LINK_PATTERN)).toHaveLength(lived.length + 1);
});

test('leaves out the label that the line already has', () => {
  expect(plainHtml(placesHtml(lived, 'Onde morou'))).toBe('Areia/PB Olinda/PE');
  expect(placesHtml([], 'Locais')).toBe('');
});

test('calls a birthplace a state when only the state is known', () => {
  const birth = { fact: LifeFact.BIRTH, label: 'Naturalidade', place: 'Paraíba, Brasil' };
  expect(plainHtml(placesHtml([birth], 'Nascimento'))).toBe('Estado: Paraíba');
  expect(plainHtml(placesHtml([{ ...birth, place: 'Areia, PB, Brasil' }], 'Nascimento'))).toBe(
    'Naturalidade: Areia/PB',
  );
  expect(plainHtml(placesHtml([{ ...birth, place: 'Vale, Brasil' }], 'Nascimento'))).toBe(
    'Naturalidade: Vale, Brasil',
  );
});
