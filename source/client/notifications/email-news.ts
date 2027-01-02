import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import {
  loadEmailNews,
  saveEmailNews,
  sendTestEmail,
} from '#source/client/notifications/email-news-client';
import { notificationsTexts } from '#source/client/texts/notifications-texts';

const startState: EmailNews = {
  canTest: false,
  isAvailable: false,
  isOn: false,
  isSaving: false,
  isTesting: false,
};
export const emailNewsStore = new Store<EmailNews>(startState);

export async function chooseEmailNews(isOn: boolean): Promise<void> {
  change({ isOn, isSaving: true });
  const failure = await saveEmailNews(isOn);
  change({ isOn: failure == null ? isOn : !isOn, isSaving: false });
  pageAction('showToast')(
    failure ?? (isOn ? notificationsTexts.emailOn : notificationsTexts.emailOff),
  );
}

export async function refreshEmailNews(): Promise<void> {
  const loaded = await loadEmailNews();
  if (loaded == null) {
    return;
  }
  const { isOn, isSaving } = emailNewsStore.current();
  change({ ...loaded, isOn: isSaving ? isOn : loaded.isOn });
}

export async function testEmailNews(): Promise<void> {
  change({ isTesting: true });
  const failure = await sendTestEmail();
  change({ isTesting: false });
  pageAction('showToast')(failure ?? notificationsTexts.emailTested);
}

function change(part: Partial<EmailNews>): void {
  emailNewsStore.change({ ...emailNewsStore.current(), ...part });
}

type EmailNews = {
  canTest: boolean;
  isAvailable: boolean;
  isOn: boolean;
  isSaving: boolean;
  isTesting: boolean;
};
