import { countedText } from '@rafaelss95/toolkit/counted-text';
import { listedText } from '#source/client/texts/joined-text';
import { windowTitles } from '#source/client/texts/window-titles';

export const glossaryTexts = {
  close: 'Fechar',
  documents: 'Documentos',
  empty: 'Nenhuma palavra encontrada',
  emptyHint: 'Tente outra palavra, ou só o começo dela.',
  openGlossary: `Ver no ${windowTitles.glossary}`,
  people: 'Fichas',
  sources:
    'Significados conferidos no Novo Dicionário da Língua Portuguesa, de Cândido de Figueiredo, e em estudos de história do Brasil e da Igreja.',
};
export const ordinaryPhrases = [
  'dos reis',
  'filiação legítima',
  'herdeira legítima',
  'herdeiras legítimas',
  'legítima herdeira',
  'levava a bandeira',
  'neta legítima',
  'neto legítimo',
  'no impedimento do',
  'rio pardo',
  'terça feira',
  'terça parte',
] as const;

export function glossaryCountText(count: number): string {
  return countedText(count, 'palavra', 'palavras');
}

export function placesCountText(documentCount: number, peopleCount: number): string {
  const counts = [
    { count: documentCount, plural: 'documentos', singular: 'documento' },
    { count: peopleCount, plural: 'fichas', singular: 'ficha' },
  ];
  return listedText(
    counts.flatMap(({ count, plural, singular }) =>
      count === 0 ? [] : [countedText(count, singular, plural)],
    ),
  );
}

export function writtenAsText(spellings: ReadonlyArray<string>): string {
  return `Nos papéis também aparece como: ${spellings.join(', ')}.`;
}

export type GlossaryWord = { forms: ReadonlyArray<string>; meaning: string; word: string };
