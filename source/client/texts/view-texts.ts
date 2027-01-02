import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { CountWords } from '#source/client/family/count-words';
import type { GenderWords } from '#source/client/family/relatives';
import type { GenerationWords } from '#source/client/texts/generation-words';
import { ancestorWords, descendantWords } from '#source/client/texts/generation-words';
import { kinshipTitle, numberedKinship } from '#source/client/texts/kinship-words';

const LIST_END = ' e ';
const PARTICLE_PATTERN = /^(?:da|das|de|do|dos) /u;
const children: readonly [CountWords, CountWords] = [
  ['filho', 'filhos'],
  ['filha', 'filhas'],
];
const married: GenderWords = { feminine: 'casada', masculine: 'casado', unknownSex: 'casado(a)' };
const pluralWords = new Map([
  ['bisneta', 'bisnetas'],
  ['bisneto', 'bisnetos'],
  ['filha', 'filhas'],
  ['filho', 'filhos'],
  ['irmã', 'irmãs'],
  ['irmão', 'irmãos'],
  ['meia-irmã', 'meias-irmãs'],
  ['meio-irmão', 'meios-irmãos'],
  ['neta', 'netas'],
  ['neto', 'netos'],
  ['prima', 'primas'],
  ['primo', 'primos'],
  ['sobrinha', 'sobrinhas'],
  ['sobrinha-neta', 'sobrinhas-netas'],
  ['sobrinho', 'sobrinhos'],
  ['sobrinho-neto', 'sobrinhos-netos'],
  ['tia', 'tias'],
  ['tia-avó', 'tias-avós'],
  ['tia-bisavó', 'tias-bisavós'],
  ['tio', 'tios'],
  ['tio-avô', 'tios-avós'],
  ['tio-bisavô', 'tios-bisavós'],
]);
export const viewCopy = {
  add: 'Adicionar',
  children,
  companionOf: {
    feminine: 'Companheira de ',
    masculine: 'Companheiro de ',
    unknownSex: 'Em união com ',
  },
  descendantGeneration: (distance: number): GenerationName =>
    generationNamed(descendantWords(distance)),
  elderGeneration: (distance: number): GenerationName => generationNamed(ancestorWords(distance)),
  emptyHint: 'Tire um dos filtros para ver mais pessoas.',
  familyOf: (name: string, word: string): string => `${name} (${word})`,
  fanHint: 'Toque num nome para ver a pessoa ou numa família para filtrar.',
  father: 'Pai',
  generations: 'Gerações',
  grandparentWords: ['avô', 'avó', 'avô', 'avó'],
  hadChildrenWith: (name: string): string => `teve filhos com ${name}`,
  isOwnerOf: (name: string): string => `${name} é `,
  joined,
  married,
  marriedTo: (word: string): string => `${capitalized(word)} com `,
  mother: 'Mãe',
  ofPerson: (word: string, name: string): string => `${word} de ${name}`,
  parent: { feminine: 'mãe', masculine: 'pai', unknownSex: 'pai ou mãe' },
  parents: 'pais',
  peopleCount: (count: number): string => countedText(count, 'pessoa', 'pessoas'),
  pluralWord: (word: string): string | null => pluralWords.get(word) ?? null,
  rootGeneration: (name: string): GenerationName => ({ heading: `Geração de ${name}`, link: name }),
  seePerson: 'Ver ficha',
  sentence: (parts: ReadonlyArray<string>): string =>
    joined(parts.map((part, index) => (index === 0 ? capitalized(part) : uncapitalized(part)))),
  siblingPlace: (place: number, count: number): string => `${place} de ${count} irmãos`,
  sidedGrandparentWords: ['avô paterno', 'avó paterna', 'avô materno', 'avó materna'],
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

function generationNamed({ plural }: GenerationWords): GenerationName {
  return { heading: `Geração dos ${numberedKinship(plural)}`, link: kinshipTitle(plural) };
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
