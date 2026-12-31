import { expect, test } from 'vitest';
import { isSameWord, spellingOf } from '#source/client/search/old-spelling';

test.each([
  { searched: 'fotografia', written: 'photographia' },
  { searched: 'teatro', written: 'Theatro' },
  { searched: 'paróquia', written: 'parochia' },
  { searched: 'cristão', written: 'christão' },
  { searched: 'cristão', written: 'christam' },
  { searched: 'batismo', written: 'baptismo' },
  { searched: 'pronto', written: 'prompto' },
  { searched: 'assunção', written: 'assumpção' },
  { searched: 'aquisição', written: 'acquisição' },
  { searched: 'ação', written: 'acção' },
  { searched: 'solene', written: 'solemne' },
  { searched: 'ciência', written: 'sciencia' },
  { searched: 'ontem', written: 'hontem' },
  { searched: 'sair', written: 'sahir' },
  { searched: 'anos', written: 'annos' },
  { searched: 'brasil', written: 'BRAZIL' },
  { searched: 'pais', written: 'paes' },
  { searched: 'faleceu', written: 'falleceo' },
  { searched: 'foram', written: 'forão' },
  { searched: 'lírio', written: 'lyrio' },
  { searched: 'camin', written: 'caminho' },
  { searched: 'cam', written: 'caminho' },
])('reads "$written" as "$searched"', ({ searched, written }) => {
  expect(isSameWord(spellingOf(written), spellingOf(searched))).toBe(true);
});

test.each([
  { searched: 'carro', written: 'caro' },
  { searched: 'chave', written: 'cave' },
  { searched: 'posse', written: 'pose' },
  { searched: 'pais', written: 'paz' },
])('keeps "$written" apart from "$searched"', ({ searched, written }) => {
  expect(isSameWord(spellingOf(written), spellingOf(searched))).toBe(false);
});
