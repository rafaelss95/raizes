import type { GenderWords } from '#source/client/family/relatives';
import type { WrittenDate, WrittenMoment } from '#source/client/family/written-moment';
import type { PhraseOptions } from '#source/client/stories/story-voice';
import { LinkLevel } from '#source/client/family/link-level';
import { momentIn, MomentLimit } from '#source/client/family/written-moment';
import { StoriesTab } from '#source/client/stories/stories-tabs';
import { capitalized, spaced } from '#source/client/texts/joined-text';
import { windowTitles } from '#source/client/texts/window-titles';
import { momentText } from '#source/client/texts/written-moment-texts';

const DOUBLE_PUNCTUATION_PATTERN = /,(?=[,.;:])/gu;
const IN_PATTERN = /^em /u;
const IN_START = 'em ';
const LOOSE_PATTERN = /^(?:(?:antes|depois|por volta) de|entre) /u;
const NATIVE_PATTERN = /^(?:Naturalidade|Estado de origem)$/u;
const OCCUPATION_PATTERN = /^Profiss(?:ão|ões)\b/u;
const RANK_PATTERN = /^Posto\b/u;
const baptized: GenderWords = {
  feminine: 'batizada',
  masculine: 'batizado',
  unknownSex: 'batizado(a)',
};
const buried: GenderWords = {
  feminine: 'sepultada',
  masculine: 'sepultado',
  unknownSex: 'sepultado(a)',
};
const pronouns: GenderWords = { feminine: 'ela', masculine: 'ele', unknownSex: '' };
const childWords: GenderWords = { feminine: 'filha', masculine: 'filho', unknownSex: 'filho(a)' };
const deceasedOwner: GenderWords = { feminine: 'dela', masculine: 'dele', unknownSex: 'dele(a)' };
const foundingParent: GenderWords = { feminine: 'mãe', masculine: 'pai', unknownSex: 'pai ou mãe' };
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
  [LinkLevel.DOCUMENT]: '',
  [LinkLevel.FAMILY]: '',
  [LinkLevel.PROBABLE]: 'provavelmente ',
  [LinkLevel.VERY_PROBABLE]: 'muito provavelmente ',
} satisfies Record<LinkLevel, string>;
const likelyWords = {
  [LinkLevel.DOCUMENT]: '',
  [LinkLevel.FAMILY]: '',
  [LinkLevel.PROBABLE]: 'provável ',
  [LinkLevel.VERY_PROBABLE]: 'muito provável ',
} satisfies Record<LinkLevel, string>;
const linkKinds = {
  [LinkLevel.DOCUMENT]: 'confirmado por documento',
  [LinkLevel.FAMILY]: 'confirmado pela família, ainda sem documento',
  [LinkLevel.PROBABLE]: 'provável, ainda sem prova',
  [LinkLevel.VERY_PROBABLE]: 'muito provável, ainda sem prova',
} satisfies Record<LinkLevel, string>;
const alsoStarts = {
  [LinkLevel.DOCUMENT]: 'Também tiveram',
  [LinkLevel.FAMILY]: 'A família confirma também',
  [LinkLevel.PROBABLE]: 'É provável que também tenham tido',
  [LinkLevel.VERY_PROBABLE]: 'É muito provável que também tenham tido',
} satisfies Record<LinkLevel, string>;
const asides = {
  [LinkLevel.DOCUMENT]: '',
  [LinkLevel.FAMILY]: ', segundo a família',
  [LinkLevel.PROBABLE]: '',
  [LinkLevel.VERY_PROBABLE]: '',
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
  begins: (names: string, count: number): PhraseOptions => ({
    name: 'begins',
    texts: [
      `Esta linha começa com ${names}.`,
      count === 1
        ? `O nome mais antigo que a árvore traz nesta linha é ${names}.`
        : `Os nomes mais antigos que a árvore traz nesta linha são ${names}.`,
      `O que se sabe desta linha começa com ${names}.`,
    ],
  }),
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
  children: ({ count, isWhole, level, names, partner }: ChildrenDetails): PhraseOptions => {
    const verb =
      partner == null ? `${adverbs[level]}tiveram` : `com ${partner}, ${adverbs[level]}teve`;
    const counted =
      count === 1 ? names : `ao menos ${countWords[count] ?? String(count)} filhos: ${names}`;
    return {
      name: 'children',
      texts: [
        `${capitalized(verb)} ${counted}${asides[level]}.`,
        isWhole && count > 1 && partner == null
          ? `A árvore traz ${countWords[count] ?? String(count)} filhos do casal: ${names}.`
          : [],
      ].flat(),
    };
  },
  comesNext: (name: string, child: string): PhraseOptions => ({
    name: 'comesNext',
    texts: [`A linha segue com ${name}, ${child}.`, `Em seguida aparece ${name}, ${child}.`],
  }),
  died: (details: DeathDetails): PhraseOptions => {
    const { adverb, age, aside, buried: burial, name, when, where } = details;
    const place = `${spaced(adverb.trim())}${spaced(where)}`;
    const ending = `${age.length === 0 ? '' : `, ${age}`}${burial}${aside}`;
    const start = [when, age].filter((part) => part.length > 0).join(', ');
    const isPlain = [adverb, aside, burial].every((part) => part.length === 0);
    const canStartWithDate =
      isPlain && name.length > 0 && where.length > 0 && when.startsWith(IN_START);
    return {
      name: 'died',
      texts: [
        capitalized(`${name} faleceu${place}${spaced(when)}${ending}.`.trim()),
        canStartWithDate ? `${capitalized(start)}, ${name} faleceu${place}.` : [],
      ].flat(),
    };
  },
  diedTogether: (names: string, adverb: string, where: string, when: string): string =>
    `${names} faleceram${spaced(adverb.trim())}${spaced(where)}${spaced(when)}.`,
  earliest: (when: string): string =>
    `A data exata mais antiga é ${when.replace(IN_PATTERN, 'de ')}.`,
  firstInCountry: (name: string, child: string): string =>
    `É com ${name}, ${child}, que esta linha aparece pela primeira vez no Brasil.`,
  foundingParent,
  hisOrHer: deceasedOwner,
  homeCountry: 'Brasil',
  introduced: ({ child, life, name, subject }: IntroductionDetails): PhraseOptions => ({
    name: 'introduced',
    texts: [
      `${name}, ${child}, ${life}.`,
      `${capitalized(child)}, ${name} ${life}.`,
      `Depois vem ${name}, ${child}. ${capitalized(subject)} ${life}.`,
    ],
  }),
  isLoose: (moment: string): boolean => LOOSE_PATTERN.test(moment),
  isNative: (label: string): boolean => NATIVE_PATTERN.test(label),
  isOccupation: (label: string): boolean => OCCUPATION_PATTERN.test(label),
  isRank: (label: string): boolean => RANK_PATTERN.test(label),
  joinsBranch: (own: string, other: string, partner: string): string =>
    `É aqui que o ramo ${own} encontra o ramo ${other}, de ${partner}.`,
  joinsLine: (partner: string): PhraseOptions => ({
    name: 'joinsLine',
    texts: [
      `É aqui que esta linha encontra a de ${partner}.`,
      `Daqui em diante, esta história se junta à de ${partner}.`,
    ],
  }),
  laterMarriage: (name: string, where: string, when: string): string =>
    `${name} casou-se de novo${spaced(where)}${spaced(when)}.`,
  native: (from: string, adverb: string, isAlive: boolean): string =>
    `${isAlive ? 'é' : 'era'} ${adverb}natural ${from}`,
  natives: (from: string): string => `Os dois eram naturais ${from}.`,
  occupation: ({ isAlive, isRank, name, subject, year }: OccupationDetails): string => {
    const present = isAlive && year == null ? 'é' : 'era';
    const verb = isRank ? 'foi' : present;
    const start = year == null || isRank ? subject : `em ${year}${spaced(subject)}`;
    return `${capitalized(`${start} ${verb} ${name}`.trim())}.`;
  },
  ownPart: (name: string): PhraseOptions => ({
    name: 'ownPart',
    texts: [
      `A família de ${name} tem história própria, mais adiante.`,
      `De onde veio ${name} é outra história, contada mais adiante.`,
    ],
  }),
  pair: ({ childName, level, parent, partner }: PairDetails): PhraseOptions => ({
    name: 'pair',
    texts: [
      `Com ${partner}, foi ${adverbs[level]}${parent} de ${childName}${asides[level]}.`,
      adverbs[level].length > 0 ? [] : `Teve ${childName} com ${partner}${asides[level]}.`,
    ].flat(),
  }),
  parentsOfWhole: 'deles',
  partTitle: (name: string): string => `De onde veio ${name}`,
  passedThrough: (names: string): string => `Por onde passou: ${names}`,
  probablePlace: (name: string): string => `${name} (provável)`,
  probableSiblings: (name: string, word: string, siblings: string): string =>
    `Segundo a família, ${name} pode ter tido também ${word}: ${siblings}.`,
  pronouns,
  sameMonth: 'no mesmo mês',
  siblingWords: { feminine: 'uma irmã', masculine: 'um irmão', unknownSex: 'um irmão ou irmã' },
  siblings: (name: string, word: string, siblings: string): string =>
    `Segundo a família, ${name} teve também ${word}: ${siblings}.`,
  siblingsWord: 'irmãos',
  summary: (name: string, count: number, generationCount: number): string =>
    `A árvore traz ${count} ${count === 1 ? 'antepassado' : 'antepassados'} de ${name}, em ${generationCount} ${generationCount === 1 ? 'geração' : 'gerações'}.`,
  tabs: {
    [StoriesTab.BEST]: 'Melhores',
    [StoriesTab.BRANCHES]: 'Ramos',
    [StoriesTab.DISCOVERIES]: 'Descobertas',
  },
  tabsLabel: 'Partes das histórias',
  title: windowTitles.stories,
  toldAsChild: (name: string, child: string): string =>
    `${name.length === 0 ? 'Era' : `${name} era`} ${child}.`,
  weakAbove: (name: string, owner: string, level: LinkLevel): string =>
    `Tudo o que vem antes de ${name} depende de um vínculo ${linkKinds[level]}: o dos pais ${owner}.`,
  weakWhole: (name: string, level: LinkLevel): string =>
    `Esta parte inteira depende de um vínculo ${linkKinds[level]}: o dos pais de ${name}.`,
};

export function childOfCouple(word: string, owner: string, level: LinkLevel): string {
  return `${likelyWords[level]}${word} ${owner}${asides[level].replace(',', '')}`;
}

export function tidyText(text: string): string {
  return text.replaceAll(DOUBLE_PUNCTUATION_PATTERN, '');
}

export function whenText(text: string): string {
  const moment = momentIn(text);
  return moment == null ? '' : momentWords(moment);
}

function momentWords({ end, limit, start }: WrittenMoment): string {
  const withoutDays = { end: { ...end, day: 0 }, limit, start: { ...start, day: 0 } };
  const isOneMonth = limit === MomentLimit.BETWEEN && isSameMonth(start, end);
  const told = momentText(isOneMonth ? { ...withoutDays, limit: MomentLimit.EXACT } : withoutDays);
  return LOOSE_PATTERN.test(told) ? told : `em ${told}`;
}

function isSameMonth(one: WrittenDate, other: WrittenDate): boolean {
  return one.year === other.year && one.month === other.month;
}

type ChildrenDetails = {
  count: number;
  isWhole: boolean;
  level: LinkLevel;
  names: string;
  partner: string | null;
};

type DeathDetails = {
  adverb: string;
  age: string;
  aside: string;
  buried: string;
  name: string;
  when: string;
  where: string;
};

type IntroductionDetails = { child: string; life: string; name: string; subject: string };

type OccupationDetails = {
  isAlive: boolean;
  isRank: boolean;
  name: string;
  subject: string;
  year: string | null;
};

type PairDetails = { childName: string; level: LinkLevel; parent: string; partner: string };
