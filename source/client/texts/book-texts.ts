import { countedText, groupedNumber } from '@rafaelss95/toolkit/counted-text';
import { ancestorNumberTexts } from '#source/client/texts/ancestor-number-texts';

export const bookTexts = {
  alwaysEnters: 'Sempre entra',
  baptism: 'Batismo',
  born: 'Nasce',
  branches: 'Os ramos mais antigos',
  children: 'Filhos',
  closing: 'Fechando o livro…',
  clue: 'Pista, ainda sem prova.',
  contents: 'Neste volume',
  counting: 'Montando as páginas…',
  creating: 'Criando o livro…',
  death: 'Óbito',
  dies: 'Falece',
  documentOriginal: 'No original',
  documentSummary: 'Resumo',
  documents: 'Documentos originais',
  enlarge: 'Toque em uma página para ver maior.',
  failure: 'Não deu para criar o livro agora. Tente de novo.',
  fanTitle: 'As gerações em leque',
  generationsTitle: 'As gerações',
  howToRead: 'Como ler este livro',
  index: 'Índice de nomes',
  legend: 'De onde vem cada informação',
  life: 'Linha da vida',
  marriage: 'Casamento',
  marries: 'Casa-se',
  missingSheet: 'Esta imagem não abriu quando o livro foi criado.',
  notes: 'Notas',
  numberingPages: 'Numerando as páginas…',
  openingPage: 'Abrindo a página…',
  pageFailure: 'Esta página não abriu.',
  pagesFailure: 'As páginas não abriram.',
  parents: 'Pais',
  people: 'Fichas das pessoas',
  preparingCover: 'Preparando a capa…',
  preparingIndex: 'Montando o índice de nomes…',
  preparingPeople: 'Escrevendo a história de cada um…',
  preparingStories: 'Contando de onde veio cada ramo…',
  preparingTree: 'Desenhando os ramos da família…',
  ready: 'O livro está pronto.',
  registry: 'Registro',
  sewing: 'Costurando as folhas…',
  tree: 'Capa, árvore e gerações',
  treeSides: 'De um lado, a família do pai. Do outro, a da mãe.',
};
export const sampleTexts = {
  cover: 'Capa',
  documents: 'Documentos',
  index: 'Índice',
  people: 'Fichas',
  tree: 'Árvore',
};
const documentPhrases = [
  'Reunindo os documentos antigos…',
  'Abrindo papéis guardados há anos…',
  'Copiando as letras de antigamente…',
  'Trazendo tudo para o português de hoje…',
  'Colocando cada página no lugar…',
];

export function ageText(age: number): string {
  return `${String(age)} ${age === 1 ? 'ano' : 'anos'}`;
}

export function branchTitle(name: string): string {
  return `O ramo de ${name}`;
}

export function childBornText(name: string): string {
  return `Nasce ${name}`;
}

export function bookFileName(name: string): string {
  return `raizes-livro-${name}.pdf`;
}

export function bookIntroduction(personCount: number): string {
  return `Este livro reúne o que a família sabe hoje sobre ${groupedNumber(personCount)} pessoas. O site Raízes continua sendo atualizado, então uma edição nova pode trazer mais.`;
}

export function bookNumberText(number: number): string {
  return `nº ${ancestorNumberTexts.number(number)}`;
}

export function bookRepeatedText(numbers: ReadonlyArray<number>): string {
  return `Aparece por ${String(numbers.length)} linhas: ${ancestorNumberTexts.numbers(numbers)}`;
}

export function bookTitle(name: string): string {
  return bookTitleLines(name).join(' ');
}

export function bookTitleLines(name: string): ReadonlyArray<string> {
  return ['A família', `de ${name}`];
}

export function continuedText(pageNumber: number): string {
  return `segue na p. ${String(pageNumber)}`;
}

export function createdOnText(day: string): string {
  return `Livro criado em ${day}.`;
}

export function parentsWithLevel(names: string, level: string): string {
  return `${names} (${level.toLowerCase()})`;
}

export function documentPhrase(share: number): string {
  return documentPhrases[Math.floor(share * documentPhrases.length)] ?? bookTexts.documents;
}

export function enlargeText(name: string): string {
  return `Ver maior: ${name}`;
}

export function pageCountText(count: number, isInside = true): string {
  const pages = countedText(count, 'página', 'páginas');
  return isInside ? pages : `${pages} fora do livro`;
}

export function openAgainText(name: string): string {
  return `Tentar abrir de novo: ${name}`;
}

export function samplePlaceText(place: number, count: number): string {
  return `Amostra ${String(place)} de ${String(count)}`;
}

export function readyText(missingSheetCount: number): string {
  if (missingSheetCount === 0) {
    return bookTexts.ready;
  }
  const missing = String(missingSheetCount);
  return `O livro está pronto. Imagens que não abriram: ${missing}.`;
}

export function treeTitle(name: string): string {
  return `A árvore de ${name}`;
}
