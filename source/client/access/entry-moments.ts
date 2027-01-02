import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { AccessEmail } from '#source/client/access/access-client';
import {
  accessTexts,
  endsInText,
  inviteEndsInText,
  seenText,
  sessionEndsInText,
} from '#source/client/texts/access-texts';
import { isGuestProfile } from '#source/infrastructure/access-profile';

const SITE_LANGUAGE = 'pt-BR';

export function additionText({ addedAt, addedBy }: AccessEmail): string | null {
  const date = instantOrNull(addedAt);
  if (date == null) {
    return null;
  }
  const author = addedBy == null ? '' : ` ${accessTexts.addedBy} ${addedBy}`;
  return `${accessTexts.addedAt} ${dayText(date)}${author}`;
}

export function dayText(date: Date): string {
  return date.toLocaleDateString(SITE_LANGUAGE);
}

export function detailTexts(entry: AccessEmail): ReadonlyArray<string> {
  const { expiresAt, lastSeenAt, profile, sessionEndsAt } = entry;
  const inviteLeft = timeLeft(expiresAt);
  const sessionLeft = timeLeft(sessionEndsAt) ?? 0;
  const hasEnded = inviteLeft != null && inviteLeft <= 0;
  const texts = [
    isGuestProfile(profile) && inviteLeft != null && !hasEnded ? inviteEndsInText(inviteLeft) : '',
    hasEnded && lastSeenAt != null ? accessTexts.inviteEnded : '',
    sessionLeft > 0 ? sessionEndsInText(sessionLeft) : '',
  ];
  return texts.filter((text) => text.length > 0);
}

export function inviteTexts({
  expiresAt,
  lastSeenAt,
  profile,
}: AccessEmail): ReadonlyArray<string> {
  const left = timeLeft(expiresAt);
  const answer = lastSeenAt == null ? accessTexts.waiting : accessTexts.accepted;
  if (!isGuestProfile(profile)) {
    return [answer];
  } else if (left == null) {
    return [answer, accessTexts.openTerm];
  }
  return [answer, left > 0 ? endsInText(left) : accessTexts.inviteEnded];
}

export function presenceText(entry: AccessEmail): string {
  const visit = visitText(entry);
  if (visit != null) {
    return visit;
  }
  return (timeLeft(entry.expiresAt) ?? 1) > 0 ? accessTexts.pendingInvite : accessTexts.inviteEnded;
}

export function sessionText({ sessionEndsAt }: AccessEmail): string {
  const left = timeLeft(sessionEndsAt) ?? 0;
  return left > 0 ? endsInText(left) : accessTexts.closedSession;
}

export function visitText({ isOnline, lastSeenAt }: AccessEmail): string | null {
  const seenAt = instantOrNull(lastSeenAt);
  if (isOnline) {
    return accessTexts.online;
  }
  return seenAt == null ? null : seenText(Math.max(0, Date.now() - seenAt.getTime()));
}

function timeLeft(text: string | null): number | null {
  const end = instantOrNull(text);
  return end == null ? null : end.getTime() - Date.now();
}
