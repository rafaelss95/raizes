import { callApi, listAt } from '#source/client/app/api-client';
import { isGuestPage } from '#source/client/app/guest-page';
import { readTextsOrNull } from '#source/client/family/reading-texts';
import { keepReadingTexts } from '#source/client/tree-changes/changes-store';
import { UnreadTextsError } from '#source/errors/unread-texts-error';
import { GUEST_TEXTS_PATH, READING_TEXTS_PATH } from '#source/infrastructure/wire-format';

const LONGEST_WAIT_IN_MILLISECONDS = 30_000;
const state: AskedTexts = { asked: null };

export async function loadReadingTexts(): Promise<void> {
  state.asked ??= askTexts();
  try {
    await state.asked;
  } catch (error) {
    state.asked = null;
    throw error;
  }
}

async function askTexts(): Promise<void> {
  const signal = AbortSignal.timeout(LONGEST_WAIT_IN_MILLISECONDS);
  const path = isGuestPage() ? GUEST_TEXTS_PATH : READING_TEXTS_PATH;
  const { body, failure, isRefused } = await callApi(path, { signal });
  if (failure != null) {
    throw new UnreadTextsError('The texts of the documents did not load', isRefused);
  }
  const texts = listAt(body, 'documents').flatMap((each) => readTextsOrNull(each) ?? []);
  keepReadingTexts(new Map(texts.map((each) => [each.id, each])));
}

type AskedTexts = { asked: Promise<void> | null };
