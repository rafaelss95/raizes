import { expect, test } from 'vitest';
import { gedcomDate, gedcomDay } from '#source/client/export/gedcom-dates';

test.each([
  [{ text: '02/03/1901, Porto (certidão)' }, '2 MAR 1901'],
  [{ text: 'março/1901, Porto' }, 'MAR 1901'],
  [{ card: '1901' }, '1901'],
  [{ card: 'n. ~1901', text: 'Por volta de 1901' }, 'ABT 1901'],
  [{ card: 'n. ~1901', isProbable: true, text: 'Por volta de 1901' }, 'ABT 1901'],
  [{ text: 'Antes de 02/03/1901 (já falecido)' }, 'BEF 2 MAR 1901'],
  [{ text: 'Antes de 1901' }, 'BEF 1901'],
  [{ text: 'Depois de 03/1901' }, 'AFT MAR 1901'],
  [{ text: 'Entre 1901 e 02/03/1903 (cartas)' }, 'BET 1901 AND 2 MAR 1903'],
  [{ isProbable: true, text: '02/03/1901' }, 'INT 2 MAR 1901 (provável)'],
  [{ card: 'n. 02/03', text: 'Aniversário em 02/03 (informado)' }, '(Aniversário em 02/03)'],
  [{ text: 'Natural do Porto' }, ''],
  [{}, ''],
])('writes %j as %j', (fact, date) => expect(gedcomDate(fact)).toBe(date));

test('writes the day of the file', () =>
  expect(gedcomDay(new Date('2026-12-30T12:00:00'))).toBe('30 DEC 2026'));
