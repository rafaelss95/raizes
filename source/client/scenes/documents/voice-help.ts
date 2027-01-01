import { StorageKey, storedText, storeText } from '#source/client/app/browser-storage';
import { elementOf } from '#source/client/page/dom';
import { isVoiceChosenBySystem, VoiceState } from '#source/client/scenes/documents/reading-voice';
import { voiceHelpTexts } from '#source/client/texts/voice-texts';

const CLOSED_TEXT = 'closed';
const unansweredStates: ReadonlySet<VoiceState> = new Set([VoiceState.MISSING]);
const helpedStates: ReadonlySet<VoiceState> = new Set([
  ...unansweredStates,
  VoiceState.FAILED,
  VoiceState.PAUSED,
  VoiceState.SPEAKING,
]);

export function showVoiceHelp(state: VoiceState): void {
  const help = elementOf('voice-help', HTMLElement);
  help.hidden = !helpedStates.has(state) || !isTouchedApple();
  if (unansweredStates.has(state)) {
    help.setAttribute('open', '');
  }
}

export function startVoiceHelp(): void {
  const help = elementOf('voice-help', HTMLElement);
  const steps = voiceHelpTexts.steps.map((step) => `<li>${step}</li>`).join('');
  help.innerHTML = `<summary class="voice-help-title">${voiceHelpTexts.title}</summary><ol class="voice-help-steps">${steps}</ol>`;
  if (storedText(StorageKey.VOICE_HELP) == null) {
    help.setAttribute('open', '');
  }
  help.addEventListener('toggle', () => {
    storeText(StorageKey.VOICE_HELP, help.hasAttribute('open') ? null : CLOSED_TEXT);
  });
}

function isTouchedApple(): boolean {
  return isVoiceChosenBySystem() && navigator.maxTouchPoints > 1;
}
