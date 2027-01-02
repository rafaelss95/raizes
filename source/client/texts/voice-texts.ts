import type { TextPart } from '#source/client/family/document-text';
import { VoiceState } from '#source/client/scenes/documents/reading-voice';
import { textPartName } from '#source/client/texts/documents-texts';

export const voiceHelpTexts = {
  steps: [
    'Tire do silencioso: puxe o canto direito da tela para baixo e toque no sino, ou mude a chave na lateral.',
    'Aumente o volume e desligue fones Bluetooth.',
    'Ainda sem som? Baixe a voz em Ajustes, Acessibilidade, Leitura e Fala (ou Conteúdo Falado), Vozes.',
  ],
  title: 'Não está ouvindo? Faça assim',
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
    'Nenhuma voz em português respondeu. Dá para baixar uma nos ajustes do dispositivo.',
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
