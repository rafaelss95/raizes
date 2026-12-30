import { expect, test } from 'vitest';
import { marriagePhrases } from '#source/client/texts/marriage-texts';

const wedding = {
  adverb: '',
  age: 30,
  aside: '',
  occupation: '',
  partner: 'Celia',
  partnerAge: 20,
  partnerSubject: 'ela',
  subject: 'ele',
  when: 'em abril de 1880',
  where: 'no Porto',
};

test('tells a wedding in three ways', () => {
  expect(marriagePhrases(wedding).texts).toStrictEqual([
    'Em abril de 1880, casou-se no Porto com Celia, de 20 anos. Ele tinha 30.',
    'O casamento com Celia foi no Porto, em abril de 1880, quando ele tinha 30 anos e ela, 20.',
    'Aos 30 anos, casou-se com Celia, de 20 anos, no Porto, em abril de 1880.',
  ]);
});

test('leaves out the age that nobody knows', () => {
  expect(marriagePhrases({ ...wedding, age: null }).texts).toStrictEqual([
    'Em abril de 1880, casou-se no Porto com Celia, de 20 anos.',
    'O casamento com Celia foi no Porto, em abril de 1880, quando ela tinha 20 anos.',
    'Casou-se com Celia, de 20 anos, no Porto, em abril de 1880.',
  ]);
  expect(marriagePhrases({ ...wedding, partnerAge: null }).texts).toStrictEqual([
    'Em abril de 1880, casou-se no Porto com Celia. Ele tinha 30 anos.',
    'O casamento com Celia foi no Porto, em abril de 1880, quando ele tinha 30 anos.',
    'Aos 30 anos, casou-se com Celia no Porto, em abril de 1880.',
  ]);
});

test('leaves out the date and the ages that nobody knows', () => {
  const bare = { ...wedding, age: null, partnerAge: null, when: '' };
  expect(marriagePhrases(bare).texts).toStrictEqual([
    'Casou-se no Porto com Celia.',
    'O casamento com Celia foi no Porto.',
    'Casou-se com Celia no Porto.',
  ]);
});
