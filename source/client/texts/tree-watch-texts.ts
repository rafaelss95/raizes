import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { TreeAlert } from '#source/client/tree-watch/alert-types';
import { SubjectKind } from '#source/client/family/family-types';
import { panelCopy } from '#source/client/texts/panel-texts';
import { AlertKind, SideKind } from '#source/client/tree-watch/alert-types';

const NAME_PATTERN =
  /mesmo nome|mesma pessoa|tamb[ée]m se chamava|são dois|são duas|repetiram o nome/iu;
const SIBLINGS_PATTERN = /g[êe]me[oa]s?|prematur|\d+ meses/iu;
const documentKinds = new Map<string, SideKind>([
  [panelCopy.baptism, SideKind.BAPTISM],
  [panelCopy.birth, SideKind.BIRTH],
  [panelCopy.death, SideKind.DEATH],
  [panelCopy.marriage, SideKind.MARRIAGE],
]);
const factPhrases = {
  [SideKind.AGE]: 'da idade',
  [SideKind.BAPTISM]: 'do batismo',
  [SideKind.BIRTH]: 'do nascimento',
  [SideKind.DEATH]: 'do óbito',
  [SideKind.MARRIAGE]: 'do casamento',
  [SideKind.PERSON]: 'da pessoa',
  [SideKind.STILL_ALIVE]: 'da ficha',
} satisfies Record<SideKind, string>;
const explanations = {
  [AlertKind.AGE_IN_DOCUMENT]: hasOtherValue,
  [AlertKind.CHILD_AFTER_DEATH]: hasOtherValue,
  [AlertKind.CLOSE_SIBLINGS]: (note): boolean => SIBLINGS_PATTERN.test(note),
  [AlertKind.DATE_IN_DOCUMENT]: hasOtherValue,
  [AlertKind.EARLY_MARRIAGE]: hasNearAge,
  [AlertKind.LONG_LIFE]: hasNearAge,
  [AlertKind.MARRIAGE_DATES]: hasOtherValue,
  [AlertKind.MISSING_DEATH]: hasNearAge,
  [AlertKind.OLD_PARENT]: hasNearAge,
  [AlertKind.REPEATED_PERSON]: (note): boolean => NAME_PATTERN.test(note),
  [AlertKind.WRONG_ORDER]: hasOtherValue,
  [AlertKind.YOUNG_PARENT]: hasNearAge,
} satisfies Record<AlertKind, (note: string, alert: TreeAlert) => boolean>;
const titles = {
  [AlertKind.AGE_IN_DOCUMENT]: ({ one }): string =>
    `A idade de ${one} no óbito não combina com o nascimento`,
  [AlertKind.CHILD_AFTER_DEATH]: ({ one, other }): string =>
    `${one} nasceu depois da morte de ${other}`,
  [AlertKind.CLOSE_SIBLINGS]: ({ amount, both }): string =>
    `${both} nasceram com ${monthsText(amount)} de diferença`,
  [AlertKind.DATE_IN_DOCUMENT]: ({ both, first }): string =>
    `A data ${first} de ${both} não é a mesma no documento`,
  [AlertKind.EARLY_MARRIAGE]: ({ amount, one }): string => `${one} casou com ${ageText(amount)}`,
  [AlertKind.LONG_LIFE]: ({ amount, one }): string => `${one} viveu ${ageText(amount)}`,
  [AlertKind.MARRIAGE_DATES]: ({ both }): string => `O casamento de ${both} tem duas datas`,
  [AlertKind.MISSING_DEATH]: ({ amount, one }): string =>
    `${one} teria ${ageText(amount)} e não tem óbito na ficha`,
  [AlertKind.OLD_PARENT]: parentAgeTitle,
  [AlertKind.REPEATED_PERSON]: ({ both }): string => `${both} podem ser a mesma pessoa`,
  [AlertKind.WRONG_ORDER]: ({ first, one, second }): string =>
    `A data ${second} de ${one} vem antes da data ${first}`,
  [AlertKind.YOUNG_PARENT]: parentAgeTitle,
} satisfies Record<AlertKind, (parts: TitleParts) => string>;
const sideLabels = {
  [SideKind.AGE]: 'Idade',
  [SideKind.BAPTISM]: 'Batismo',
  [SideKind.BIRTH]: 'Nascimento',
  [SideKind.DEATH]: 'Óbito',
  [SideKind.MARRIAGE]: 'Casamento',
  [SideKind.PERSON]: 'Pessoa',
  [SideKind.STILL_ALIVE]: 'Óbito',
} satisfies Record<SideKind, string>;
export const treeWatchTexts = {
  empty: 'Nada estranho na árvore',
  emptyHint:
    'O site confere a árvore todos os dias. Quando algo novo parecer errado, aparece aqui e no sino.',
  hint: 'Toque em um dos lados para abrir a ficha ou o documento. O site nunca corrige sozinho.',
  reopen: 'Voltar a avisar',
  reopened: 'O aviso voltou para a lista.',
  settle: 'Está certo assim',
  settled: 'Certo. Este aviso não volta mais.',
  settledTitle: (count: number): string => `Marcados como certos (${String(count)})`,
  withoutDates: 'Sem datas',
  withoutDeath: 'Sem data na ficha',
};
export const treeWatchWords = {
  agePattern: /(?<!\p{L}|\d|há )\d{1,3} anos?(?!\p{L})/u,
  datePattern: /(?<day>\d{1,2})º? de (?<month>\p{L}+) de (?<year>\d{4})/gu,
  factOfDocument: (kind: string): SideKind | null => documentKinds.get(kind) ?? null,
  isBefore: (limit: string): boolean => limit.startsWith('antes'),
};

export function alertTitle({ amount, kind, personIds, sides }: TreeAlert, names: Names): string {
  const [one = '', other = ''] = personIds.map((id) => names.get(id) ?? '');
  const [first, second] = sides.map((side) => factPhrases[side.kind]);
  return titles[kind]({
    amount: amount ?? 0,
    both: other.length === 0 ? one : `${one} e ${other}`,
    first: first ?? '',
    one,
    other,
    second: second ?? '',
  });
}

export function explainsAlert(note: string, alert: TreeAlert): boolean {
  return explanations[alert.kind](note, alert);
}

export function openSideText(place: string): string {
  return `Abrir ${place}`;
}

export function sideLabel(kind: SideKind, isDocument: boolean): string {
  return isDocument ? `${sideLabels[kind]} no documento` : sideLabels[kind];
}

export function treeAlertsText(count: number): string {
  return `${countedText(count, 'coisa', 'coisas')} para conferir na árvore`;
}

function ageText(years: number): string {
  return years === 0 ? 'menos de um ano' : `cerca de ${countedText(years, 'ano', 'anos')}`;
}

function hasNearAge(note: string, { amount }: TreeAlert): boolean {
  const age = amount ?? 0;
  return [age - 1, age, age + 1].some((near) => note.includes(`${String(near)} anos`));
}

function hasOtherValue(note: string, { sides }: TreeAlert): boolean {
  const inDocuments = sides.filter(({ subject }) => subject.kind === SubjectKind.DOCUMENT);
  return (inDocuments.length === 0 ? sides : inDocuments).every(({ text }) => note.includes(text));
}

function monthsText(months: number): string {
  return months === 0 ? 'menos de um mês' : countedText(months, 'mês', 'meses');
}

function parentAgeTitle({ amount, one, other }: TitleParts): string {
  return `${one} tinha ${ageText(amount)} quando ${other} nasceu`;
}

type Names = ReadonlyMap<string, string>;

type TitleParts = {
  amount: number;
  both: string;
  first: string;
  one: string;
  other: string;
  second: string;
};
