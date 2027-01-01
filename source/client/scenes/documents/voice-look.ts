import { VoiceState } from '#source/client/scenes/documents/reading-voice';

const PAUSE_SHAPE = '<path d="M9 6v12M15 6v12"/>';
const PLAY_SHAPE = '<path d="M8 5.500l10.500 6.500L8 18.500z"/>';
const SPEAKER_SHAPE =
  '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>';
const voiceShapes = {
  [VoiceState.FAILED]: SPEAKER_SHAPE,
  [VoiceState.MISSING]: SPEAKER_SHAPE,
  [VoiceState.PAUSED]: PLAY_SHAPE,
  [VoiceState.SILENT]: SPEAKER_SHAPE,
  [VoiceState.SPEAKING]: PAUSE_SHAPE,
} satisfies Record<VoiceState, string>;

export function iconHtml(shape: string): string {
  return `<svg aria-hidden="true" class="scene-icon" viewBox="0 0 24 24">${shape}</svg>`;
}

export function voiceShape(state: VoiceState): string {
  return voiceShapes[state];
}
