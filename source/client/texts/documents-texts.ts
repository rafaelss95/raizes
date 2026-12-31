import { TextPart } from '#source/client/family/document-text';
import { withoutFamiliarNumber } from '#source/client/texts/generation-words';

const FIRST_WORD_PATTERN = /^(?:(?<ordinal>\d+)[ªº] )?(?<word>\S+)/u;
const NUMBER_END = 'º)';
const SIGNATURE_PATTERN = /^(?:O )?Vigario/u;
const UNNAMED_KINSHIP_PATTERN = /^(?:Sem|Parente)/u;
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
export const possessiveWords = { feminine: 'Sua', masculine: 'Seu', neutral: 'Seu(sua)' };
export const possessivePlurals = { feminine: 'Suas', masculine: 'Seus' };

export function correctText(part: TextPart, isDirect: boolean): string {
  return `${isDirect ? 'Corrigir' : 'Sugerir correção para'} ${partNames[part]}`;
}

export function isNamedKinship(label: string): boolean {
  return label.length > 0 && !UNNAMED_KINSHIP_PATTERN.test(label);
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

export function originalBookText(year: string): string {
  return `Ver o livro original, de ${year}`;
}

export function ownerText({ kinship, ownerName, possessive }: DocumentOwner): string {
  return ownerName == null
    ? `${possessive} ${withoutFamiliarNumber(kinship).toLowerCase()}`
    : `${withoutFamiliarNumber(kinship)} de ${ownerName}`;
}

export function parentsText(ownerName: string | null): string {
  return ownerName == null ? 'Seus pais' : `Pais de ${ownerName}`;
}

export function pauseText(part: TextPart): string {
  return `Pausar ${partNames[part]}`;
}

export function pluralKinshipText(kinship: string): string {
  const { ordinal, word = '' } = FIRST_WORD_PATTERN.exec(kinship)?.groups ?? {};
  const plural = ordinal == null ? `${word}s` : `${ordinal}ºs ${word}s`;
  return kinship.replace(FIRST_WORD_PATTERN, plural).replace(NUMBER_END, 'ºs)');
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

export type DocumentOwner = { kinship: string; ownerName: string | null; possessive: string };
