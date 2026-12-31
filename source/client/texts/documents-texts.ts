import { TextPart } from '#source/client/family/document-text';

const FIRST_WORD_PATTERN = /^(?:(?<ordinal>\d+)[ªº] )?(?<word>\S+)/u;
const SIGNATURE_PATTERN = /^(?:O )?Vigario/u;
const UNNAMED_KINSHIP_PATTERN = /^(?:Sem|Parente)/u;
export const documentTexts = {
  clue: 'Pista',
  failure: 'Não consegui abrir a imagem. O texto está logo abaixo.',
  literalVoice: 'A leitura é literal. A voz pode tropeçar nas abreviações do texto antigo.',
  opening: 'Abrindo o livro…',
  readAgain: 'Ler de novo',
  skip: 'Pular leitura',
  tryAgain: 'Tentar de novo',
};
const partNames = {
  [TextPart.SUMMARY]: 'o resumo',
  [TextPart.TRANSCRIPTION]: 'a transcrição',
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

export function originalBookText(year: string): string {
  return `Ver o livro original, de ${year}`;
}

export function ownerText({ kinship, ownerName, possessive }: DocumentOwner): string {
  return ownerName == null
    ? `${possessive} ${kinship.toLowerCase()}`
    : `${kinship} de ${ownerName}`;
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
  return kinship.replace(FIRST_WORD_PATTERN, plural);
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
