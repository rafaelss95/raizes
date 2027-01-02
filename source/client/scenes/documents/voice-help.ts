import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { isVoiceChosenBySystem, VoiceState } from '#source/client/scenes/documents/reading-voice';

const CLOSED_TEXT = 'closed';
const helpedStates: ReadonlySet<VoiceState> = new Set([
  VoiceState.FAILED,
  VoiceState.MISSING,
  VoiceState.PAUSED,
  VoiceState.SPEAKING,
]);

export function isHelpedVoice(state: VoiceState): boolean {
  return helpedStates.has(state) && isVoiceChosenBySystem() && navigator.maxTouchPoints > 1;
}

export function isVoiceHelpOpen(state: VoiceState): boolean {
  return state === VoiceState.MISSING || storedText(StorageKey.VOICE_HELP) == null;
}

export function storeVoiceHelp(isOpen: boolean): void {
  storeText(StorageKey.VOICE_HELP, isOpen ? null : CLOSED_TEXT);
}
