import type { Kinship } from '#source/client/texts/kinship-words';
import { TextPart } from '#source/client/family/document-text';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import { capitalized } from '#source/client/texts/joined-text';
import { kinshipInSentence, kinshipOfViewer } from '#source/client/texts/kinship-words';

export enum OwnerRelation {
  CITED = 'cited',
  FATHER = 'father',
  MOTHER = 'mother',
}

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
  reservedNote:
    'Abrem você, as pessoas citadas nele e quem o perfil de acesso permitir. Os outros veem um cadeado.',
  savedReserved: 'Documento reservado. Vale em cerca de um minuto.',
};
export const lockedTexts = {
  note: 'Este documento é reservado. Só abre para as pessoas citadas nele e para quem tem permissão no perfil de acesso.',
};
const voiceButtonTexts = {
  [VoiceState.FAILED]: 'Ouvir',
  [VoiceState.MISSING]: 'Ouvir',
  [VoiceState.PAUSED]: 'Continuar',
  [VoiceState.SILENT]: 'Ouvir',
  [VoiceState.SPEAKING]: 'Pausar',
} satisfies Record<VoiceState, string>;
const voiceActions = {
  [VoiceState.FAILED]: 'Ouvir',
  [VoiceState.MISSING]: 'Ouvir',
  [VoiceState.PAUSED]: 'Continuar a ouvir',
  [VoiceState.SILENT]: 'Ouvir',
  [VoiceState.SPEAKING]: 'Pausar',
} satisfies Record<VoiceState, string>;
const voiceNotices = {
  [VoiceState.FAILED]: 'A voz parou no meio. Toque em Ouvir para tentar de novo.',
  [VoiceState.MISSING]:
    'Este dispositivo não tem voz em português. Dá para baixar uma nos Ajustes, em Acessibilidade.',
  [VoiceState.PAUSED]: '',
  [VoiceState.SILENT]: '',
  [VoiceState.SPEAKING]: '',
} satisfies Record<VoiceState, string>;
const textTabNames = {
  [TextPart.SUMMARY]: 'Resumo',
  [TextPart.TODAY]: 'Português de hoje',
  [TextPart.TRANSCRIPTION]: 'Português da época',
} satisfies Record<TextPart, string>;
const relationTexts = {
  [OwnerRelation.CITED]: 'Cita',
  [OwnerRelation.FATHER]: 'Pai:',
  [OwnerRelation.MOTHER]: 'Mãe:',
} satisfies Record<OwnerRelation, string>;
export const possessiveWords = { feminine: 'sua', masculine: 'seu', unknownSex: 'seu(sua)' };
export const possessivePlurals = { feminine: 'suas', masculine: 'seus' };

export function correctText(part: TextPart, isDirect: boolean): string {
  return `${isDirect ? 'Corrigir' : 'Sugerir correção para'} ${partNames[part]}`;
}

export function isSignature(line: string): boolean {
  return SIGNATURE_PATTERN.test(line);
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

export function ownerText(owner: DocumentOwner): string {
  return capitalized(ownerInSentence(owner));
}

export function ownerInSentence({ kinship, ownerName, possessive }: DocumentOwner): string {
  const text = kinshipInSentence(kinship);
  return ownerName == null ? kinshipOfViewer(text, possessive) : `${text} de ${ownerName}`;
}

export function parentsInSentence(ownerName: string | null): string {
  return ownerName == null ? `${possessivePlurals.masculine} pais` : `pais de ${ownerName}`;
}

export function relativeText(
  relation: OwnerRelation,
  name: string,
  kinship: string | null,
): string {
  return [`${relationTexts[relation]} ${name}`, kinship ?? []].flat().join(', ');
}

export function severalKinship(kinship: Kinship): Kinship {
  const [first = '', ...rest] = kinship.word.split(' ');
  return { ...kinship, word: [`${first}s`, ...rest].join(' ') };
}

export function sheetPlaceText(sheetNumber: number, sheetCount: number): string {
  return `Folha ${String(sheetNumber)} de ${String(sheetCount)}`;
}

export function sourceLinkText(address: string): string {
  return `${sourceSiteText(sourceHost(address))} ↗`;
}

export function speedText(rate: number): string {
  return `${rate.toLocaleString('pt-BR')}x`;
}

export function textTabName(part: TextPart): string {
  return textTabNames[part];
}

export function voiceButtonText(state: VoiceState): string {
  return voiceButtonTexts[state];
}

export function voiceNotice(state: VoiceState): string {
  return voiceNotices[state];
}

export function voiceToolText(state: VoiceState, part: TextPart): string {
  return `${voiceActions[state]} ${partNames[part]}`;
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
