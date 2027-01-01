import type { ReadingSpeed } from '#source/client/scenes/documents/reading-speed';
import type { VoiceState } from '#source/client/scenes/documents/reading-voice';
import { elementOf } from '#source/client/page/dom';
import { closestElement } from '#source/client/scenes/camera/window-motion';
import {
  readingSpeeds,
  speedOrNull,
  speedRate,
} from '#source/client/scenes/documents/reading-speed';
import { showVoiceHelp, startVoiceHelp } from '#source/client/scenes/documents/voice-help';
import { iconHtml, voiceShape } from '#source/client/scenes/documents/voice-look';
import { speedText } from '#source/client/texts/documents-texts';
import { voiceButtonText, voiceNotice } from '#source/client/texts/voice-texts';

export function showChosenSpeed(chosen: ReadingSpeed): void {
  for (const button of elementOf('reading-speeds', HTMLElement).querySelectorAll<HTMLElement>(
    '[data-speed]',
  )) {
    button.setAttribute('aria-pressed', String(button.dataset.speed === chosen));
  }
}

export function showVoiceState(state: VoiceState): void {
  const button = elementOf('reading-listen', HTMLElement);
  if (button.dataset.voice === state) {
    return;
  }
  button.dataset.voice = state;
  button.innerHTML = `${iconHtml(voiceShape(state))}<span>${voiceButtonText(state)}</span>`;
  elementOf('voice-notice', HTMLElement).textContent = voiceNotice(state);
  showVoiceHelp(state);
}

export function startReadingBar({ changeSpeed, listen }: ReadingBarActions): void {
  startVoiceHelp();
  const speeds = elementOf('reading-speeds', HTMLElement);
  speeds.innerHTML = readingSpeeds.map((speed) => speedHtml(speed)).join('');
  speeds.addEventListener('click', (event) => {
    const speed = speedOrNull(closestElement(event, '[data-speed]')?.dataset.speed);
    if (speed != null) {
      changeSpeed(speed);
    }
  });
  elementOf('reading-listen', HTMLElement).addEventListener('click', listen);
}

function speedHtml(speed: ReadingSpeed): string {
  return `<button aria-pressed="false" class="reading-speed text-tab" data-speed="${speed}" type="button">${speedText(speedRate(speed))}</button>`;
}

type ReadingBarActions = { changeSpeed: (speed: ReadingSpeed) => void; listen: () => void };
