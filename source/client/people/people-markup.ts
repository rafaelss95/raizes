import type { Person } from '#source/client/family/family-types';
import type { ListSection } from '#source/client/windows/growing-list';
import { currentViewerId } from '#source/client/app/viewer';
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
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';
import { plainSection } from '#source/client/windows/growing-list';

const ROWS_START = '<ul class="suggestion-rows" data-rows>';

export function peopleList(
  people: ReadonlyArray<Person>,
  canInvite: boolean,
): ReadonlyArray<ListSection> {
  if (people.length === 0) {
    return [
      plainSection(
        emptyListHtml({
          drawing: EmptyDrawing.LENS,
          hint: peopleTexts.emptyHint,
          title: peopleTexts.empty,
        }),
      ),
    ];
  }
  const viewerId = currentViewerId();
  const others = people.filter(({ id }) => id !== viewerId);
  const viewerPeople = people.filter(({ id }) => id === viewerId);
  const sections = [...groupedBy(others, ({ name }) => initialOf(name))].map(
    ([initial, listed]) => ({
      closing: '</ul></section>',
      opening: `<section class="question-section"><h3 class="question-section-title">${escapedHtml(initial)}</h3>${ROWS_START}`,
      rows: rowsOf(listed),
    }),
  );
  return [
    plainSection(canInvite ? invitationHtml() : ''),
    { closing: '</ul>', opening: ROWS_START, rows: rowsOf(viewerPeople) },
    sections,
  ].flat();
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

function rowsOf(people: ReadonlyArray<Person>): ListSection['rows'] {
  return people.map((person) => (): string => rowHtml(person));
}
