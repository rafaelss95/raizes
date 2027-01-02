import { expect, test } from 'vitest';
import { LinkLevel } from '#source/client/family/link-level';
import { storiesTexts, whenText } from '#source/client/texts/stories-texts';

test.each([
  { moment: '18/11/1927', text: 'em novembro de 1927' },
  { moment: '11/1927', text: 'em novembro de 1927' },
  { moment: 'depois de 11/1927', text: 'depois de novembro de 1927' },
  { moment: 'entre 11/12/1927 e 1929', text: 'entre dezembro de 1927 e 1929' },
  { moment: 'entre 11/12/1927 e 12/12/1927', text: 'em dezembro de 1927' },
  { moment: 'ontem', text: '' },
  { moment: 'Novembro/1927', text: 'em novembro de 1927' },
  { moment: 'por volta de 1900', text: 'por volta de 1900' },
  { moment: '1900', text: 'em 1900' },
])('tells the moment "$moment"', ({ moment, text }) => expect(whenText(moment)).toBe(text));

test.each([
  { isAlive: true, isRank: false, text: 'Ela é professora.', year: null },
  { isAlive: true, isRank: false, text: 'Em 1950 ela era professora.', year: '1950' },
  { isAlive: false, isRank: false, text: 'Ela era professora.', year: null },
  { isAlive: false, isRank: true, text: 'Ela foi professora.', year: '1950' },
])('tells the occupation as "$text"', ({ isAlive, isRank, text, year }) => {
  const details = { isAlive, isRank, name: 'professora', subject: 'ela', year };
  expect(storiesTexts.occupation(details)).toBe(text);
});

test.each([
  { count: 1, partner: null, text: 'Tiveram Ana.' },
  { count: 3, partner: null, text: 'Tiveram ao menos três filhos: Ana.' },
  { count: 12, partner: 'Gil', text: 'Com Gil, teve ao menos 12 filhos: Ana.' },
])('tells $count children', ({ count, partner, text }) => {
  const details = { count, level: LinkLevel.DOCUMENT, names: 'Ana', partner };
  const [first] = storiesTexts.children({ ...details, isWhole: false }).texts;
  expect(first).toBe(text);
});

test('has a second way to tell every child of a couple', () => {
  const details = { isWhole: true, level: LinkLevel.DOCUMENT, names: 'Ana', partner: null };
  expect(storiesTexts.children({ ...details, count: 2 }).texts).toContain(
    'A árvore traz dois filhos do casal: Ana.',
  );
  expect(storiesTexts.children({ ...details, count: 11 }).texts).toContain(
    'A árvore traz 11 filhos do casal: Ana.',
  );
});

test.each([
  { ancestorCount: 1, generationCount: 1, text: '1 antepassado de Ana, em 1 geração' },
  { ancestorCount: 6, generationCount: 2, text: '6 antepassados de Ana, em 2 gerações' },
])('counts "$text"', ({ ancestorCount, generationCount, text }) =>
  expect(storiesTexts.summary('Ana', ancestorCount, generationCount)).toContain(text),
);

test('joins the burial and the birthplace to the sentence', () => {
  expect(storiesTexts.buriedIn('sepultada', 'no Porto', true)).toBe(', e foi sepultada no Porto');
  expect(storiesTexts.buriedIn('sepultada', 'no Porto', false)).toBe(' e foi sepultada no Porto');
  expect(storiesTexts.native('do Porto', '', true)).toBe('é natural do Porto');
  expect(storiesTexts.native('do Porto', '', false)).toBe('era natural do Porto');
});

test('tells who else the tree brings and whose child someone was', () => {
  expect(storiesTexts.also(null, 'Ana')).toBe('A árvore traz também: Ana.');
  expect(storiesTexts.also(LinkLevel.DOCUMENT, 'Ana')).toBe('Também tiveram: Ana.');
  expect(storiesTexts.toldAsChild('', 'filha de Gil')).toBe('Era filha de Gil.');
  expect(storiesTexts.toldAsChild('Ana', 'filha de Gil')).toBe('Ana era filha de Gil.');
});
