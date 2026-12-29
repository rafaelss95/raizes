import { expect, test } from 'vitest';
import {
  birthplaceSentence,
  distanceText,
  familyOriginText,
  joinedPlacesText,
  joinedText,
  meetingOriginsText,
  originText,
  OriginVerb,
  partialEndingTitle,
  placeAndStateText,
  placeGroupText,
  unknownEndingTitle,
  unknownOriginText,
} from '#source/client/texts/journey-texts';

test('tells where people come from', () => {
  expect(joinedText(['Ana', 'Beto', 'Caio'])).toBe('Ana, Beto e Caio');
  expect(joinedText([])).toBe('');
  expect(originText(['Ana', 'Beto'], OriginVerb.CAME, 'da Ilha')).toBe('Ana e Beto vieram da Ilha');
  expect(originText(['Ana', 'Beto'], OriginVerb.IS, 'da Ilha')).toBe('Ana e Beto são da Ilha');
  expect(originText(['Ana'], OriginVerb.WAS, 'da Ilha')).toBe('Ana era da Ilha');
  expect(meetingOriginsText(['Ana é da Ilha', 'Beto é do Vale'])).toBe(
    'Ana é da Ilha, e Beto é do Vale',
  );
  expect(familyOriginText('Ana', ['da Ilha', 'do Vale'])).toBe(
    'a família de Ana era da Ilha e do Vale',
  );
  expect(unknownOriginText('Ana', true)).toBe('ainda não sabemos de onde era Ana');
  expect(unknownOriginText('Ana', false)).toBe('ainda não sabemos de onde é Ana');
  expect(birthplaceSentence('Ana', 'na Ilha', null)).toBe('Ana nasceu na Ilha.');
});

test('names the places', () => {
  expect(placeAndStateText('Vale', 'Praia')).toBe('Vale, Praia');
  expect(placeAndStateText('Vale', null)).toBe('Vale');
  expect(joinedPlacesText('Vale', ['Praia'])).toBe('Vale e Praia');
  expect(placeGroupText('Vale', true)).toBe('Vale e região');
  expect(partialEndingTitle({ name: 'Vale', toText: 'ao Vale' })).toContain('chega ao Vale');
  expect(partialEndingTitle({ name: 'Vale' })).toContain('chega a Vale');
  expect(unknownEndingTitle(null)).toMatch(/sua/u);
});

test.each([
  { kilometers: 1500, text: '1500', thousands: 1 },
  { kilometers: 6500, text: '6 mil', thousands: 6 },
])('writes $kilometers kilometers', ({ kilometers, text, thousands }) => {
  expect(distanceText(kilometers, thousands)).toBe(text);
});
