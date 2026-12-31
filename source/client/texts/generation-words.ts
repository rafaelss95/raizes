import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { GenderWords } from '#source/client/family/relatives';

const FIRST_NUMBERED_DEGREE = 3;
const LAST_FAMILIAR_DEGREE = 10;
const NUMBER_PATTERN = / \((?<degree>\d+)[ªº]s?\)/u;
const nearAncestors = [
  { feminine: 'Mãe', masculine: 'Pai', neutral: 'Pai/Mãe', plural: 'Pais' },
  { feminine: 'Avó', masculine: 'Avô', neutral: 'Avô/Avó', plural: 'Avós' },
  { feminine: 'Bisavó', masculine: 'Bisavô', neutral: 'Bisavô/Bisavó', plural: 'Bisavós' },
];
const nearDescendants = [
  { feminine: 'Filha', masculine: 'Filho', neutral: 'Filho(a)', plural: 'Filhos' },
  { feminine: 'Neta', masculine: 'Neto', neutral: 'Neto(a)', plural: 'Netos' },
  { feminine: 'Bisneta', masculine: 'Bisneto', neutral: 'Bisneto(a)', plural: 'Bisnetos' },
];
const stems = [
  'Tetr',
  'Pent',
  'Hex',
  'Hept',
  'Oct',
  'Ene',
  'Dec',
  'Undec',
  'Duodec',
  'Tridec',
  'Tetradec',
  'Pentadec',
  'Hexadec',
  'Heptadec',
  'Octadec',
  'Eneadec',
];

export function ancestorWords(level: number): GenerationWords {
  const degree = level - 1;
  const near = nearAncestors[degree];
  if (near != null) {
    return near;
  }
  const stem = degree === FIRST_NUMBERED_DEGREE ? 'Tris' : stemOf(degree);
  return stem == null
    ? {
        feminine: `${degree}ª avó`,
        masculine: `${degree}º avô`,
        neutral: `${degree}º avô/avó`,
        plural: `${degree}ºs avós`,
      }
    : {
        feminine: `${stem}avó (${degree}ª)`,
        masculine: `${stem}avô (${degree}º)`,
        neutral: `${stem}avô/${stem}avó (${degree}º)`,
        plural: `${stem}avós (${degree}ºs)`,
      };
}

export function descendantWords(level: number): GenerationWords {
  const degree = level - 1;
  const near = nearDescendants[degree];
  if (near != null) {
    return near;
  }
  const stem = stemOf(degree);
  const beginning = stem == null ? null : `${stem}a`;
  const word = degree === FIRST_NUMBERED_DEGREE ? 'Tri' : beginning;
  return word == null
    ? {
        feminine: `${degree}ª neta`,
        masculine: `${degree}º neto`,
        neutral: `${degree}º neto(a)`,
        plural: `${degree}ºs netos`,
      }
    : {
        feminine: `${word}neta (${degree}ª)`,
        masculine: `${word}neto (${degree}º)`,
        neutral: `${word}neto(a) (${degree}º)`,
        plural: `${word}netos (${degree}ºs)`,
      };
}

export function auntWords(level: number): GenderWords {
  const { feminine, masculine, neutral } = ancestorWords(level);
  return level === 1
    ? { feminine: 'Tia', masculine: 'Tio', neutral: 'Tio/Tia' }
    : {
        feminine: `Tia-${feminine.toLowerCase()}`,
        masculine: `Tio-${masculine.toLowerCase()}`,
        neutral: `Tio-${neutral.toLowerCase()}`,
      };
}

export function nephewWords(level: number): GenderWords {
  const { feminine, masculine, neutral } = descendantWords(level);
  return level === 1
    ? { feminine: 'Sobrinha', masculine: 'Sobrinho', neutral: 'Sobrinho(a)' }
    : {
        feminine: `Sobrinha-${feminine.toLowerCase()}`,
        masculine: `Sobrinho-${masculine.toLowerCase()}`,
        neutral: `Sobrinho(a)-${neutral.toLowerCase()}`,
      };
}

export function withoutFamiliarNumber(label: string): string {
  const degree = NUMBER_PATTERN.exec(label)?.groups?.degree;
  return degree == null || numberFrom(degree) > LAST_FAMILIAR_DEGREE
    ? label
    : label.replace(NUMBER_PATTERN, '');
}

function stemOf(degree: number): string | undefined {
  return stems[degree - FIRST_NUMBERED_DEGREE - 1];
}

export type GenerationWords = GenderWords & PluralWord;

type PluralWord = { plural: string };
