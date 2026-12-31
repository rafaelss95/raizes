import type { AccessEmail } from '#source/client/access/access-client';
import { askToConfirm } from '#source/client/access/access-confirmation';
import { nameOf } from '#source/client/access/access-markup';
import { accessTexts, blockEmailText, cancelCalendarText } from '#source/client/texts/access-texts';

export function askAboutEntry(
  { accessCalendar, accessRemove }: DOMStringMap,
  entry: AccessEmail,
  { cancelCalendar, remove }: EntryActions,
): void {
  if (accessCalendar != null) {
    askToConfirm(accessTexts.cancelCalendar, cancelCalendarText(nameOf(entry)), cancelCalendar);
  } else if (accessRemove != null) {
    askToConfirm(accessTexts.block, blockEmailText(entry.email), remove);
  }
}

type EntryActions = { cancelCalendar: () => void; remove: () => void };
