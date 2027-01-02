import { pageAction } from '#source/client/app/page-actions';

export async function copyText(text: string, { copied, copyFailed }: CopyTexts): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    pageAction('showToast')(copyFailed);
    return false;
  }
  pageAction('showToast')(copied);
  return true;
}

type CopyTexts = { copied: string; copyFailed: string };
