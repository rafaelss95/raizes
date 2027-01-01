import type { TextPart } from '#source/client/family/document-text';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import { textPartName } from '#source/client/texts/documents-texts';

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
    'Nenhuma voz em português respondeu. No iPhone, baixe uma em Ajustes, Acessibilidade, Leitura e Fala, Vozes. Em versões antigas do iOS, o nome é Conteúdo Falado.',
  [VoiceState.PAUSED]: '',
  [VoiceState.SILENT]: '',
  [VoiceState.SPEAKING]: '',
} satisfies Record<VoiceState, string>;

export function voiceButtonText(state: VoiceState): string {
  return voiceButtonTexts[state];
}

export function voiceNotice(state: VoiceState): string {
  return voiceNotices[state];
}

export function voiceToolText(state: VoiceState, part: TextPart): string {
  return `${voiceActions[state]} ${textPartName(part)}`;
}
