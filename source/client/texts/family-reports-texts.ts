import type { WeakLevel } from '#source/client/family/link-level';
import type { PersonUnion } from '#source/client/family/person-unions';
import { DescentState } from '#source/client/family/descendants';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { descendantWords } from '#source/client/texts/generation-words';
import { capitalized, listedText } from '#source/client/texts/joined-text';
import { otherMarriageText } from '#source/client/texts/told-marriage-texts';

const HIDDEN_CHARACTERS_PATTERN = /[\\/:*?"<>|]+/gu;
const stateTexts = {
  [DescentState.AFTER_PROBABLE]: 'Vem de um parentesco sem prova',
  [DescentState.FIRM]: null,
  [DescentState.PROBABLE]: 'Pais sem prova',
} satisfies Record<DescentState, string | null>;
export const reportTexts = {
  close: 'Fechar',
  failure: 'Tentar de novo',
  preparing: 'Preparando o PDF…',
  save: 'Baixar PDF',
};
export const descendantsTexts = {
  allUnions: 'Todos os casamentos',
  numbers: (sample: string): string =>
    `O número mostra o caminho: ${sample} é o 3º filho do 2º filho da pessoa do começo. Os filhos vão do mais velho ao mais novo, e quem não tem data fica no fim.`,
  person: 'De quem',
  probable: 'Pais prováveis ou muito prováveis: falta um documento que prove o parentesco.',
  title: 'Descendentes',
  union: 'Filhos com',
};
export const familySheetTexts = {
  birth: 'Nascimento',
  burial: 'Sepultamento',
  childless: 'Nenhum filho conhecido.',
  children: 'Filhos',
  couple: 'Casal',
  documents: 'Documentos e fontes',
  otherUnions: 'Outros casamentos',
  parents: 'Pais',
  parentsSheet: 'Folha dos pais',
  title: 'Folha de família',
  undocumented: 'Nenhum documento no acervo ainda.',
  unionWith: 'Casamento',
  viewSheet: 'Folha de família',
};

export function alreadyListedText(number: string): string {
  return `Já aparece no número ${number}`;
}

export function childrenOfText(number: string, names: ReadonlyArray<string>): string {
  return `Filhos de ${number} ${listedText(names)}`;
}

export function coupleNames(names: ReadonlyArray<string>): string {
  return listedText(names);
}

export function descendantsCountText(count: number, generationCount: number): string {
  const people = `${String(count)} ${count === 1 ? 'descendente' : 'descendentes'}`;
  const generations = `${String(generationCount)} ${generationCount === 1 ? 'geração' : 'gerações'}`;
  return `${people} em ${generations}`;
}

export function descendantsTitle(names: ReadonlyArray<string>): string {
  return `Descendentes de ${listedText(names)}`;
}

export function familySheetTitle(names: ReadonlyArray<string>): string {
  return `Folha de família de ${listedText(names)}`;
}

export function generationTitle(level: number): string {
  return `${String(level)}ª geração: ${descendantWords(level).plural.word}`;
}

export function nameWithYears(name: string, years: string | null): string {
  return years == null ? name : `${name} (${years})`;
}

export function outsideChildrenText(names: ReadonlyArray<string>): string {
  return `Também nos documentos: ${listedText(names)}`;
}

export function reportFileName(title: string): string {
  return `${title.replaceAll(HIDDEN_CHARACTERS_PATTERN, ' ').trim()}.pdf`;
}

export function stateText(state: DescentState): string | null {
  return stateTexts[state];
}

function otherUnionText({ isProbable, isWedding, name, year }: PersonUnion): string {
  return `${isWedding ? '' : 'união '}${otherMarriageText(name, year, isProbable)}`;
}

export function otherUnionsText(unions: ReadonlyArray<PersonUnion>): string {
  return capitalized(unions.map((union) => otherUnionText(union)).join('; '));
}

export function unionText({ isProbable, isWedding, name, year }: PersonUnion): string {
  const start = isWedding ? 'Casamento' : 'União';
  return `${start} ${otherMarriageText(name, year, isProbable)}`;
}

export function weakParentsText(level: WeakLevel, reason: string | null): string {
  return confidenceTexts.weakLink(confidenceTexts.parentsLevels[level], reason);
}
