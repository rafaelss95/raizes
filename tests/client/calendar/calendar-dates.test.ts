import { expect, test } from 'vitest';
import { birthdayDates, memoryDates } from '#source/client/calendar/calendar-dates';
import { setFamily } from '#source/client/family/family-store';
import { Proof } from '#source/client/family/family-types';
import { birthdayEventText, birthMemoryText, deathMemoryText } from '#source/copy';
import { familyWithPerson } from '#tests/support/scene-family';

const BIRTH_YEAR = 1930;
const DEATH_YEAR = 1999;

test('lists only the living with a known day, without the year', () => {
  setFamily(familyWithPerson('father', { shortBirth: 'n. 1970' }));
  expect(birthdayDates()).toStrictEqual([
    {
      day: 2,
      id: 'birthday child',
      month: 3,
      text: birthdayEventText('Ana Clara Lago'),
      year: null,
    },
  ]);
});

test('tells the birth and the death of who died, and what is not proven', () => {
  setFamily(
    familyWithPerson('grandfather', {
      baptism: '05/02/1930',
      birth: '01/02/1930',
      death: '03/04/1999',
      deathProof: Proof.CERTIFICATE,
    }),
  );
  expect(memoryDates().map(({ text }) => text)).toStrictEqual([
    `${birthMemoryText('Gil Lago Filho', BIRTH_YEAR)} (data provável)`,
    deathMemoryText('Gil Lago Filho', DEATH_YEAR),
  ]);
});
