import { pageAction } from '#source/client/app/page-actions';
import { fileRefusal } from '#source/client/forms/attachment-rules';
import { elementOf } from '#source/client/page/dom';
import { sendFind } from '#source/client/questions/finds-client';
import { findFormHtml } from '#source/client/questions/questions-markup';
import { questionsTexts } from '#source/client/texts/questions-texts';

const form: FindForm = { files: [], isBusy: false };

export function chooseFiles(files: ReadonlyArray<File>): void {
  const refusals = files.flatMap((file, index) => fileRefusal(file, index) ?? []);
  const [firstRefusal] = refusals;
  form.files = refusals.length === 0 ? files : [];
  elementOf('find-file-names', HTMLElement).textContent =
    form.files.length === 0 ? questionsTexts.attach : form.files.map(({ name }) => name).join(', ');
  showHint(firstRefusal ?? questionsTexts.findHint, refusals.length > 0);
}

export function openFindForm(): void {
  form.files = [];
  footElement().innerHTML = findFormHtml();
}

export async function sendFindForm(openId: string, isCurrent: () => boolean): Promise<boolean> {
  const { files, isBusy } = form;
  const message = elementOf('find-note', HTMLTextAreaElement).value.trim();
  if (isBusy) {
    return false;
  } else if (files.length === 0 && message.length === 0) {
    showHint(questionsTexts.findMissing, true);
    return false;
  }
  form.isBusy = true;
  showHint(questionsTexts.sending, false);
  const failure = await sendFind(openId, files, message);
  form.isBusy = false;
  if (failure == null) {
    pageAction('showToast')(questionsTexts.sent);
    if (isCurrent()) {
      footElement().replaceChildren();
    }
  } else if (isCurrent()) {
    showHint(failure, true);
  } else {
    pageAction('showToast')(failure);
  }
  return failure == null;
}

function footElement(): HTMLElement {
  return elementOf('questions-foot', HTMLElement);
}

function showHint(text: string, isError: boolean): void {
  const hint = footElement().querySelector('[data-element="find-hint"]');
  if (hint != null) {
    hint.textContent = text;
    hint.classList.toggle('error', isError);
  }
}

type FindForm = { files: ReadonlyArray<File>; isBusy: boolean };
