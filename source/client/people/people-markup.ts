import type { Person } from '#source/client/family/family-types';
import { currentViewerId } from '#source/client/app/viewer';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { cardYears } from '#source/client/family/card-dates';
import { groupedBy } from '#source/client/family/grouped';
import { monogramHtml } from '#source/client/family/monogram';
import { normalizedText } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { hasPhoto, isOwnPhoto } from '#source/client/photos/person-photos';
import { fileFieldHtml } from '#source/client/photos/photo-markup';
import { peopleTexts } from '#source/client/texts/people-texts';
import { photoTexts } from '#source/client/texts/photo-texts';

export function peopleListHtml(people: ReadonlyArray<Person>, canInvite: boolean): string {
  if (people.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.LENS,
      hint: peopleTexts.emptyHint,
      title: peopleTexts.empty,
    });
  }
  const viewerId = currentViewerId();
  const others = people.filter(({ id }) => id !== viewerId);
  const viewerPeople = people.filter(({ id }) => id === viewerId);
  const sections = [...groupedBy(others, ({ name }) => initialOf(name))].map(
    ([initial, listed]) =>
      `<section class="question-section"><h3 class="question-section-title">${escapedHtml(initial)}</h3>${rowsHtml(listed)}</section>`,
  );
  return `${canInvite ? invitationHtml() : ''}${rowsHtml(viewerPeople)}${sections.join('')}`;
}

function initialOf(name: string): string {
  return normalizedText(name).charAt(0).toUpperCase();
}

function invitationHtml(): string {
  const id = currentViewerId();
  return id == null || !isOwnPhoto(id) || hasPhoto(id)
    ? ''
    : `<label class="photo-choice photo-invitation">${monogramHtml(id)}<span><b class="photo-invitation-title">${photoTexts.inviteTitle}</b><small class="photo-invitation-hint">${photoTexts.inviteHint}</small></span>${fileFieldHtml('')}</label>`;
}

function rowHtml(person: Person): string {
  const { id, name } = person;
  const role = roleInList(id);
  const roleHtml =
    role.length === 0 ? '' : `<small class="suggestion-detail">${escapedHtml(role)}</small>`;
  return `<li class="suggestion-item"><button class="people-row suggestion-row" data-person="${id}" type="button">${monogramHtml(id)}<span class="who"><b class="suggestion-title who-name">${escapedHtml(name)}</b>${roleHtml}<small class="suggestion-detail">${withCrossIcon(cardYears(person))}</small></span></button></li>`;
}

function rowsHtml(people: ReadonlyArray<Person>): string {
  return people.length === 0
    ? ''
    : `<ul class="suggestion-rows">${people.map((person) => rowHtml(person)).join('')}</ul>`;
}
