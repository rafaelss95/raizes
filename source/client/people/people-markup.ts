import type { Person } from '#source/client/family/family-types';
import type { PeopleFilter } from '#source/client/people/people-filter';
import { currentViewerId } from '#source/client/app/viewer';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { cardYears } from '#source/client/family/card-dates';
import { family, isGuest } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { LinkLevel } from '#source/client/family/link-level';
import { monogramHtml } from '#source/client/family/monogram';
import { normalizedText } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { LifeState, MissingPart } from '#source/client/people/people-filter';
import { hasPhoto, isOwnPhoto } from '#source/client/photos/person-photos';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { lifeTexts, missingTexts, peopleTexts } from '#source/client/texts/people-texts';
import { photoTexts } from '#source/client/texts/photo-texts';

export function peopleFiltersHtml({ branch, level, life, missing }: PeopleFilter): string {
  const branches = family().branches.map(({ id, name }) => ({ text: name, value: id }));
  return [
    selectHtml('branch', { every: peopleTexts.everyBranch, label: peopleTexts.branches }, [
      branch,
      branches,
    ]),
    selectHtml('life', { every: peopleTexts.everyLife, label: peopleTexts.life }, [
      life,
      optionsOf(LifeState, lifeTexts),
    ]),
    selectHtml('level', { every: peopleTexts.everyLevel, label: peopleTexts.levels }, [
      level,
      optionsOf(LinkLevel, confidenceTexts.levels),
    ]),
    isGuest()
      ? ''
      : selectHtml('missing', { every: peopleTexts.nothingMissing, label: peopleTexts.missing }, [
          missing,
          optionsOf(MissingPart, missingTexts),
        ]),
  ].join('');
}

export function peopleListHtml(people: ReadonlyArray<Person>, canInvite: boolean): string {
  if (people.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.LENS,
      hint: peopleTexts.emptyHint,
      title: peopleTexts.empty,
    });
  }
  const sections = [...groupedBy(people, ({ name }) => initialOf(name))].map(
    ([initial, listed]) =>
      `<section class="question-section"><h3 class="question-section-title">${escapedHtml(initial)}</h3><ul class="suggestion-rows">${listed.map((person) => rowHtml(person)).join('')}</ul></section>`,
  );
  return `${canInvite ? invitationHtml() : ''}${sections.join('')}`;
}

function initialOf(name: string): string {
  return normalizedText(name).charAt(0).toUpperCase();
}

function invitationHtml(): string {
  const id = currentViewerId();
  return id == null || !isOwnPhoto(id) || hasPhoto(id)
    ? ''
    : `<button class="photo-invitation" data-photo-of="${id}" type="button">${monogramHtml(id)}<span><b>${photoTexts.inviteTitle}</b><small>${photoTexts.inviteHint}</small></span></button>`;
}

function optionsOf<T extends string>(
  kinds: Readonly<Record<string, T>>,
  texts: Readonly<Record<T, string>>,
): ReadonlyArray<FilterOption> {
  return Object.values(kinds).map((value) => ({ text: texts[value], value }));
}

function rowHtml(person: Person): string {
  const { id, name } = person;
  const role = roleInList(id);
  const roleHtml =
    role.length === 0 ? '' : `<small class="suggestion-detail">${escapedHtml(role)}</small>`;
  return `<li class="suggestion-item"><button class="people-row suggestion-row" data-person="${id}" type="button">${monogramHtml(id)}<span class="who"><b class="suggestion-title who-name">${escapedHtml(name)}</b>${roleHtml}<small class="suggestion-detail">${withCrossIcon(cardYears(person))}</small></span></button></li>`;
}

function selectHtml(
  name: keyof PeopleFilter,
  { every, label }: SelectTexts,
  [chosen, options]: readonly [string | null, ReadonlyArray<FilterOption>],
): string {
  const rows = options.map(
    ({ text, value }) =>
      `<option${value === chosen ? ' selected' : ''} value="${escapedHtml(value)}">${escapedHtml(text)}</option>`,
  );
  return `<div data-filtered="${String(chosen != null)}"><span hidden id="people-${name}-label">${label}</span><select aria-labelledby="people-${name}-label" data-element="people-${name}" data-people-filter="${name}"><option value="">${every}</option>${rows.join('')}</select></div>`;
}

type FilterOption = { text: string; value: string };

type SelectTexts = { every: string; label: string };
