import type { Kinship } from '#source/client/texts/kinship-words';
import { TextPart } from '#source/client/family/document-text';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipInSentence } from '#source/client/texts/kinship-words';

const SIGNATURE_PATTERN = /^(?:O )?Vigario/u;
export const documentTexts = {
  clue: 'Pista',
  failure: 'Não consegui abrir a imagem. O texto está logo abaixo.',
  literalVoice: 'A leitura é literal. A voz pode tropeçar nas abreviações do texto antigo.',
  oldWords: 'Palavras antigas',
  openAsYourself: 'Abrir como você',
  opening: 'Abrindo o livro…',
  readAgain: 'Ler de novo',
  reserved: 'Reservado',
  skip: 'Pular leitura',
  tryAgain: 'Tentar de novo',
};
const partNames = {
  [TextPart.SUMMARY]: 'o resumo',
  [TextPart.TODAY]: 'o texto em português de hoje',
  [TextPart.TRANSCRIPTION]: 'a transcrição',
} satisfies Record<TextPart, string>;
export const documentLevelTexts = {
  everyone: 'Toda a família',
  everyoneNote: 'Qualquer pessoa da família abre este documento.',
  failure: 'Não consegui mudar o nível agora. Tente de novo.',
  legend: 'Quem pode abrir',
  openToFamily: 'Aberto a toda a família. Vale em cerca de um minuto.',
  reserved: 'Reservado',
  reservedNote: 'Só você e as pessoas citadas no documento abrem. Os outros veem um cadeado.',
  savedReserved: 'Documento reservado. Vale em cerca de um minuto.',
};
export const lockedTexts = {
  note: 'Este documento é reservado. Só abre para as pessoas citadas nele e para o administrador principal.',
};
const textTabNames = {
  [TextPart.SUMMARY]: 'Resumo',
  [TextPart.TODAY]: 'Português de hoje',
  [TextPart.TRANSCRIPTION]: 'Português da época',
} satisfies Record<TextPart, string>;
export const possessiveWords = { feminine: 'Sua', masculine: 'Seu', unknownSex: 'Seu(sua)' };
export const possessivePlurals = { feminine: 'Suas', masculine: 'Seus' };

export function correctText(part: TextPart, isDirect: boolean): string {
  return `${isDirect ? 'Corrigir' : 'Sugerir correção para'} ${partNames[part]}`;
}

export function isSignature(line: string): boolean {
  return SIGNATURE_PATTERN.test(line);
}

export function listenText(part: TextPart): string {
  return `Ouvir ${partNames[part]}`;
}

export function lockedAsText(name: string): string {
  return `É assim que ${name} vê este documento: fechado. Para você, ele continua aberto.`;
}

export function reservedDocumentText(year: string): string {
  return `Documento reservado, de ${year}`;
}

export function reservedTitleText(title: string): string {
  return `${title}, ${documentTexts.reserved.toLowerCase()}`;
}

export function originalBookText(year: string): string {
  return `Ver o livro original, de ${year}`;
}

export function ownerText({ kinship, ownerName, possessive }: DocumentOwner): string {
  const text = kinshipInSentence(kinship);
  return ownerName == null ? `${possessive} ${text}` : `${capitalized(text)} de ${ownerName}`;
}

export function parentsText(ownerName: string | null): string {
  return ownerName == null ? 'Seus pais' : `Pais de ${ownerName}`;
}

export function pauseText(part: TextPart): string {
  return `Pausar ${partNames[part]}`;
}

export function severalKinship(kinship: Kinship): Kinship {
  const [first = '', ...rest] = kinship.word.split(' ');
  return { ...kinship, word: [`${first}s`, ...rest].join(' ') };
}

export function resumeText(part: TextPart): string {
  return `Continuar a ouvir ${partNames[part]}`;
}

export function sheetPlaceText(sheetNumber: number, sheetCount: number): string {
  return `Folha ${String(sheetNumber)} de ${String(sheetCount)}`;
}

export function sourceLinkText(address: string): string {
  return `${sourceSiteText(sourceHost(address))} ↗`;
}

export function textTabName(part: TextPart): string {
  return textTabNames[part];
}

function sourceHost(address: string): string {
  return URL.canParse(address) ? new URL(address).hostname.toLowerCase() : '';
}

function sourceSiteText(host: string): string {
  if (host === 'familysearch.org' || host.endsWith('.familysearch.org')) {
    return 'FamilySearch';
  }
  return host === 'acervo.tjba.jus.br' ? 'Acervo TJBA' : 'Ver fonte';
}

export type DocumentOwner = { kinship: Kinship; ownerName: string | null; possessive: string };
