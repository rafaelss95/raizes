import { expect, test } from 'vitest';
import { glossaryPieces } from '#source/client/glossary/glossary-pieces';

function marked(texts: ReadonlyArray<ReadonlyArray<string>>): ReadonlyArray<ReadonlyArray<string>> {
  return glossaryPieces(texts).map((parts) =>
    parts.map((pieces) =>
      pieces.map(({ entry, text }) => (entry == null ? text : `[${entry.id}:${text}]`)).join(''),
    ),
  );
}

test.each([
  {
    name: 'only the first time in every text together',
    texts: [['O alferes e o alferes'], ['Outro alferes']],
    written: [['O [alferes:alferes] e o alferes'], ['Outro alferes']],
  },
  {
    name: 'a word that goes across two parts',
    texts: [['O inven', 'tariante disse']],
    written: [['O [inventariante:inven]', '[inventariante:tariante] disse']],
  },
  {
    name: 'two words in one part',
    texts: [['', 'Alferes e inventariante']],
    written: [['', '[alferes:Alferes] e [inventariante:inventariante]']],
  },
  { name: 'nothing else', texts: [['Pai & filho'], []], written: [['Pai & filho'], []] },
])('marks $name', ({ texts, written }) => expect(marked(texts)).toStrictEqual(written));
