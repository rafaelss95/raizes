import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import {
  loadEmailNews,
  saveEmailNews,
  sendTestEmail,
} from '#source/client/notifications/email-news-client';
import { elementOf } from '#source/client/page/dom';
import { notificationsTexts } from '#source/client/texts/notifications-texts';

export async function refreshEmailNews(): Promise<void> {
  const loaded = await loadEmailNews();
  if (loaded == null) {
    return;
  }
  const { canTest, isAvailable, isOn } = loaded;
  elementOf('email-news', HTMLElement).hidden = !isAvailable;
  elementOf('email-news-test', HTMLElement).hidden = !canTest;
  if (!choiceElement().disabled) {
    choiceElement().checked = isOn;
  }
}

export function startEmailNews(): void {
  choiceElement().addEventListener('change', () => {
    saveChoice().catch(ignoreFailure);
  });
  elementOf('email-news-test', HTMLButtonElement).addEventListener('click', () => {
    sendTest().catch(ignoreFailure);
  });
}

function choiceElement(): HTMLInputElement {
  return elementOf('email-news-choice', HTMLInputElement);
}

async function saveChoice(): Promise<void> {
  const choice = choiceElement();
  const isOn = choice.checked;
  choice.disabled = true;
  const failure = await saveEmailNews(isOn);
  choice.disabled = false;
  if (failure != null) {
    choice.checked = !isOn;
  }
  pageAction('showToast')(
    failure ?? (isOn ? notificationsTexts.emailOn : notificationsTexts.emailOff),
  );
}

async function sendTest(): Promise<void> {
  const button = elementOf('email-news-test', HTMLButtonElement);
  button.disabled = true;
  const failure = await sendTestEmail();
  button.disabled = false;
  pageAction('showToast')(failure ?? notificationsTexts.emailTested);
}
