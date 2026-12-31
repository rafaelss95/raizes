import type { CountWords } from '#source/client/family/count-words';
import type { GenderWords } from '#source/client/family/relatives';

const LIST_END = ' e ';
const PARTICLE_PATTERN = /^(?:da|das|de|do|dos) /u;
const children: readonly [CountWords, CountWords] = [
  ['filho', 'filhos'],
  ['filha', 'filhas'],
];
const descendantGenerations = [
  { heading: 'Geração dos filhos', link: 'Filhos' },
  { heading: 'Geração dos netos', link: 'Netos' },
  { heading: 'Geração dos bisnetos', link: 'Bisnetos' },
  { heading: 'Geração dos trinetos', link: 'Trinetos' },
  { heading: 'Geração dos tetranetos', link: 'Tetranetos' },
  { heading: 'Geração dos pentanetos', link: 'Pentanetos' },
  { heading: 'Geração dos hexanetos', link: 'Hexanetos' },
  { heading: 'Geração dos heptanetos', link: 'Heptanetos' },
  { heading: 'Geração dos octanetos', link: 'Octanetos' },
  { heading: 'Geração dos eneanetos', link: 'Eneanetos' },
  { heading: 'Geração dos decanetos', link: 'Decanetos' },
];
const elderGenerations = [
  { heading: 'Geração dos pais', link: 'Pais' },
  { heading: 'Geração dos avós', link: 'Avós' },
  { heading: 'Geração dos bisavós', link: 'Bisavós' },
  { heading: 'Geração dos trisavós', link: 'Trisavós' },
  { heading: 'Geração dos tetravós', link: 'Tetravós' },
  { heading: 'Geração dos pentavós', link: 'Pentavós' },
  { heading: 'Geração dos hexavós', link: 'Hexavós' },
  { heading: 'Geração dos heptavós', link: 'Heptavós' },
  { heading: 'Geração dos octavós', link: 'Octavós' },
  { heading: 'Geração dos eneavós', link: 'Eneavós' },
  { heading: 'Geração dos decavós', link: 'Decavós' },
];
const married: GenderWords = { feminine: 'casada', masculine: 'casado', neutral: 'casado(a)' };
const pluralWords = new Map([
  ['Bisneta', 'bisnetas'],
  ['Bisneto', 'bisnetos'],
  ['Filha', 'filhas'],
  ['Filho', 'filhos'],
  ['Irmã', 'irmãs'],
  ['Irmão', 'irmãos'],
  ['Meia-irmã', 'meias-irmãs'],
  ['Meio-irmão', 'meios-irmãos'],
  ['Neta', 'netas'],
  ['Neto', 'netos'],
  ['Prima', 'primas'],
  ['Primo', 'primos'],
  ['Sobrinha', 'sobrinhas'],
  ['Sobrinha-neta', 'sobrinhas-netas'],
  ['Sobrinho', 'sobrinhos'],
  ['Sobrinho-neto', 'sobrinhos-netos'],
  ['Tia', 'tias'],
  ['Tia-avó', 'tias-avós'],
  ['Tia-bisavó', 'tias-bisavós'],
  ['Tio', 'tios'],
  ['Tio-avô', 'tios-avós'],
  ['Tio-bisavô', 'tios-bisavós'],
]);
export const viewCopy = {
  children,
  companionOf: {
    feminine: 'Companheira de ',
    masculine: 'Companheiro de ',
    neutral: 'Em união com ',
  },
  descendantGeneration: (distance: number): GenerationName =>
    descendantGenerations[distance - 1] ?? {
      heading: `Geração dos ${distance - 1}ºs netos`,
      link: `${distance - 1}ºs netos`,
    },
  elderGeneration: (distance: number): GenerationName =>
    elderGenerations[distance - 1] ?? {
      heading: `Geração dos ${distance - 1}ºs avós`,
      link: `${distance - 1}ºs avós`,
    },
  emptyHint: 'Tire um dos filtros para ver mais pessoas.',
  fanHint: 'Toque num nome para ver a pessoa ou numa família para filtrar.',
  father: 'Pai',
  generations: 'Gerações',
  isOwnerOf: (name: string): string => `${name} é `,
  joined,
  married,
  marriedTo: (word: string): string => `${capitalized(word)} com `,
  mother: 'Mãe',
  ofPerson: (word: string, name: string): string => `${word} de ${name}`,
  parent: { feminine: 'mãe', masculine: 'pai', neutral: 'pai ou mãe' },
  parents: 'pais',
  peopleCount: (count: number): string => `${count} ${count === 1 ? 'pessoa' : 'pessoas'}`,
  pluralWord: (word: string): string | null => pluralWords.get(word) ?? null,
  rootGeneration: (name: string): GenerationName => ({ heading: `Geração de ${name}`, link: name }),
  seePerson: 'Ver ficha',
  sentence: (parts: ReadonlyArray<string>): string =>
    joined(parts.map((part, index) => (index === 0 ? capitalized(part) : uncapitalized(part)))),
  siblingPlace: (place: number, count: number): string => `${place} de ${count} irmãos`,
  suggest: 'Sugerir informação',
  trail: 'Caminho até aqui',
  treeHint: 'Toque em + para abrir um galho e num nome para ver a pessoa.',
  unknownParent: (word: string, name: string): string =>
    `${word} de ${name} ainda não identificado. Sugerir informação`,
  viewer: 'Você',
  viewerGeneration: { heading: 'Sua geração', link: 'Você' },
  wasMarriedTo: (word: string): string => `Foi ${word} com `,
  withCompanion: (name: string): string => `com ${name}`,
  withFormerSpouse: (word: string, name: string): string => `foi ${word} com ${name}`,
  withSpouse: (word: string, name: string): string => `${word} com ${name}`,
  withoutParticle: (surname: string): string => surname.replace(PARTICLE_PATTERN, ''),
  youngerGeneration: { heading: 'Geração seguinte', link: 'Seguinte' },
};

function capitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function joined(parts: ReadonlyArray<string>): string {
  return [parts.slice(0, -1).join(', '), parts.at(-1) ?? '']
    .filter((part) => part.length > 0)
    .join(LIST_END);
}

function uncapitalized(text: string): string {
  return `${text.charAt(0).toLowerCase()}${text.slice(1)}`;
}

export type GenerationName = { heading: string; link: string };
