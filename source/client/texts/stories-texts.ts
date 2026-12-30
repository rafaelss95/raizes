import { numberFrom } from '@rafaelss95/toolkit/parsed-number';
import type { GenderWords } from '#source/client/family/relatives';
import { LinkLevel } from '#source/client/family/link-level';
import { monthNames } from '#source/client/texts/birthdays-texts';

const IN_PATTERN = /^em /u;
const LOOSE_PATTERN = /^(?:antes|por volta) de /u;
const MOMENT_PATTERN =
  /^(?<start>(?:antes|por volta) de )?(?:(?:\d\d\/(?<month>\d\d)|(?<monthName>\p{L}+))\/)?(?<year>\d{4})$/u;
const NATIVE_PATTERN = /^(?:Naturalidade|Estado de origem)$/u;
const OCCUPATION_PATTERN = /^Profiss(?:ão|ões)\b/u;
const RANK_PATTERN = /^Posto\b/u;
const baptized: GenderWords = {
  feminine: 'batizada',
  masculine: 'batizado',
  neutral: 'batizado(a)',
};
const buried: GenderWords = {
  feminine: 'sepultada',
  masculine: 'sepultado',
  neutral: 'sepultado(a)',
};
const childWords: GenderWords = { feminine: 'filha', masculine: 'filho', neutral: 'filho(a)' };
const deceasedOwner: GenderWords = { feminine: 'dela', masculine: 'dele', neutral: 'dele(a)' };
const foundingParent: GenderWords = { feminine: 'mãe', masculine: 'pai', neutral: 'pai ou mãe' };
const countWords = [
  'nenhum',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
] as const;
const adverbs = {
  [LinkLevel.BOOK]: '',
  [LinkLevel.DOCUMENT]: '',
  [LinkLevel.FAMILY]: '',
  [LinkLevel.PROBABLE]: 'provavelmente ',
} satisfies Record<LinkLevel, string>;
const likelyWords = {
  [LinkLevel.BOOK]: '',
  [LinkLevel.DOCUMENT]: '',
  [LinkLevel.FAMILY]: '',
  [LinkLevel.PROBABLE]: 'provável ',
} satisfies Record<LinkLevel, string>;
const linkKinds = {
  [LinkLevel.BOOK]: 'que só está em livro',
  [LinkLevel.DOCUMENT]: 'documentado',
  [LinkLevel.FAMILY]: 'contado pela família, ainda sem documento',
  [LinkLevel.PROBABLE]: 'provável, ainda sem prova',
} satisfies Record<LinkLevel, string>;
const alsoStarts = {
  [LinkLevel.BOOK]: 'Um livro acrescenta',
  [LinkLevel.DOCUMENT]: 'Também tiveram',
  [LinkLevel.FAMILY]: 'A família conta também',
  [LinkLevel.PROBABLE]: 'É provável que também tenham tido',
} satisfies Record<LinkLevel, string>;
const asides = {
  [LinkLevel.BOOK]: ', segundo um livro',
  [LinkLevel.DOCUMENT]: '',
  [LinkLevel.FAMILY]: ', segundo a família',
  [LinkLevel.PROBABLE]: '',
} satisfies Record<LinkLevel, string>;
export const storiesTexts = {
  adverbs,
  ageOf: (age: number): string => `aos ${age} anos`,
  also: (level: LinkLevel | null, names: string): string =>
    `${level == null ? 'A árvore traz também' : alsoStarts[level]}: ${names}.`,
  asides,
  baptized,
  baptizedHere: (word: string, adverb: string, when: string): string =>
    `foi ${adverb}${word} lá${spaced(when)}`,
  baptizedIn: (word: string, adverb: string, where: string, when: string): string =>
    `foi ${adverb}${word}${spaced(where)}${spaced(when)}`,
  baptizedWhere: (word: string, adverb: string, when: string): string =>
    `onde foi ${adverb}${word}${spaced(when)}`,
  begins: (names: string): string => `A linha começa com ${names}.`,
  born: (adverb: string, where: string, when: string): string =>
    `nasceu${spaced(adverb.trim())}${spaced(where)}${spaced(when)}`,
  branchName: (name: string): string => `Ramo ${name}`,
  branchesLabel: 'Ramos',
  buried,
  buriedIn: (word: string, where: string, hasAge: boolean): string =>
    `${hasAge ? ',' : ''} e foi ${word} ${where}`,
  childOf: (word: string, parents: string, level: LinkLevel): string =>
    `${adverbs[level]}${word} de ${parents}${asides[level]}`,
  childWords,
  children: ({ count, level, names, partner }: ChildrenDetails): string => {
    const verb =
      partner == null ? `${adverbs[level]}tiveram` : `com ${partner}, ${adverbs[level]}teve`;
    const counted =
      count === 1 ? names : `ao menos ${countWords[count] ?? String(count)} filhos: ${names}`;
    return `${capitalized(verb)} ${counted}${asides[level]}.`;
  },
  comesNext: (name: string, child: string): string => `Depois vem ${name}, ${child}.`,
  died: (adverb: string, where: string, when: string, age: string): string =>
    `faleceu${spaced(adverb.trim())}${spaced(where)}${spaced(when)}${age.length === 0 ? '' : `, ${age}`}`,
  earliest: (when: string): string =>
    `A data exata mais antiga é ${when.replace(IN_PATTERN, 'de ')}.`,
  firstInCountry: (name: string): string =>
    `Nesta linha, ${name} é a primeira pessoa com um lugar registrado no Brasil.`,
  foundingParent,
  hisOrHer: deceasedOwner,
  homeCountry: 'Brasil',
  isLoose: (moment: string): boolean => LOOSE_PATTERN.test(moment),
  isNative: (label: string): boolean => NATIVE_PATTERN.test(label),
  isOccupation: (label: string): boolean => OCCUPATION_PATTERN.test(label),
  isRank: (label: string): boolean => RANK_PATTERN.test(label),
  joinsBranch: (own: string, other: string, partner: string): string =>
    `Aqui o ramo ${own} se junta ao ramo ${other}, de ${partner}.`,
  joinsLine: (partner: string): string => `Aqui esta linha se junta à de ${partner}.`,
  laterMarriage: (name: string, where: string, when: string): string =>
    `${name} casou-se de novo${spaced(where)}${spaced(when)}.`,
  married: ({ adverb, age, partner, partnerAge, when, where }: MarriageDetails): string => {
    const start = [when, age == null ? '' : `aos ${age} anos`].filter((part) => part.length > 0);
    const ofPartner = partnerAge == null ? '' : `, de ${partnerAge} anos`;
    const text = `${[...start, 'casou-se'].join(', ')}${spaced(adverb.trim())}${spaced(where)} com ${partner}${ofPartner}.`;
    return capitalized(text);
  },
  native: (from: string, adverb: string, isAlive: boolean): string =>
    `${isAlive ? 'é' : 'era'} ${adverb}natural ${from}`,
  natives: (names: string, from: string): string => `${names} eram naturais ${from}.`,
  occupation: ({ isAlive, isRank, name, subject, year }: OccupationDetails): string => {
    const present = isAlive && year == null ? 'é' : 'era';
    const verb = isRank ? 'foi' : present;
    const start = year == null || isRank ? subject : `em ${year}${spaced(subject)}`;
    return `${capitalized(`${start} ${verb} ${name}`.trim())}.`;
  },
  ownPart: (name: string): string => `A família de ${name} tem história própria, mais abaixo.`,
  pair: (parent: string, childName: string, partner: string, level: LinkLevel): string =>
    `Com ${partner}, foi ${adverbs[level]}${parent} de ${childName}${asides[level]}.`,
  parentsOfWhole: 'deles',
  partTitle: (name: string): string => `De onde veio ${name}`,
  passedThrough: (names: string): string => `Por onde passou: ${names}`,
  probablePlace: (name: string): string => `${name} (provável)`,
  sameMonth: 'no mesmo mês',
  siblingWords: { feminine: 'uma irmã', masculine: 'um irmão', neutral: 'um irmão ou irmã' },
  siblings: (name: string, word: string, siblings: string): string =>
    `Segundo a família, ${name} teve também ${word}: ${siblings}.`,
  siblingsWord: 'irmãos',
  summary: (name: string, count: number, generationCount: number): string =>
    `A árvore traz ${count} ${count === 1 ? 'antepassado' : 'antepassados'} de ${name}, em ${generationCount} ${generationCount === 1 ? 'geração' : 'gerações'}.`,
  title: 'Histórias',
  toldAsChild: (name: string, child: string): string =>
    `${name.length === 0 ? 'Era' : `${name} era`} ${child}.`,
  weakAbove: (name: string, owner: string, level: LinkLevel): string =>
    `Tudo o que vem antes de ${name} depende de um vínculo ${linkKinds[level]}: o dos pais ${owner}.`,
  weakWhole: (name: string, level: LinkLevel): string =>
    `Esta parte inteira depende de um vínculo ${linkKinds[level]}: o dos pais de ${name}.`,
};

export function capitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function childOfCouple(word: string, owner: string, level: LinkLevel): string {
  return `${likelyWords[level]}${word} ${owner}${asides[level].replace(',', '')}`;
}

export function fromPlaceText(fromText: string, aside: string): string {
  return `${fromText}${aside.length === 0 ? '' : ` (${aside})`}`;
}

export function listedText(items: ReadonlyArray<string>): string {
  const last = items.at(-1) ?? '';
  return items.length <= 1 ? last : `${items.slice(0, -1).join(', ')} e ${last}`;
}

export function whenText(moment: string): string {
  const { month, monthName, start, year } = MOMENT_PATTERN.exec(moment)?.groups ?? {};
  const name = month == null ? monthName?.toLowerCase() : monthNames[numberFrom(month) - 1];
  const day = name == null ? year : `${name} de ${year ?? ''}`;
  return year == null ? '' : `${start ?? 'em '}${day ?? ''}`;
}

function spaced(text: string): string {
  return text.length === 0 ? '' : ` ${text}`;
}

type ChildrenDetails = { count: number; level: LinkLevel; names: string; partner: string | null };

type MarriageDetails = {
  adverb: string;
  age: number | null;
  partner: string;
  partnerAge: number | null;
  when: string;
  where: string;
};

type OccupationDetails = {
  isAlive: boolean;
  isRank: boolean;
  name: string;
  subject: string;
  year: string | null;
};
