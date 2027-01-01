import type { GenerationName } from '#source/client/texts/view-texts';
import type { FamilyGroup, GroupPerson } from '#source/client/views/generation-groups';
import { viewState } from '#source/client/app/view-state';
import { isInConfirmation } from '#source/client/controls/confirmation-filter';
import { EmptyDrawing, emptyListHtml } from '#source/client/dialogs/empty-list';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { shortPersonName } from '#source/client/family/names';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { peopleTexts } from '#source/client/texts/people-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { directRelatives, familyGroups } from '#source/client/views/generation-groups';
import { visibleLevels } from '#source/client/views/generation-levels';
import { generationName } from '#source/client/views/generation-name';

const COLUMNS = 4;
const PHONE_COLUMNS = 2;

export function generationsHtml(): string {
  const levels = visibleLevels();
  if (levels.size === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.LENS,
      hint: viewCopy.emptyHint,
      title: peopleTexts.empty,
    });
  }
  const direct = directRelatives(viewState.rootId);
  const generations = [...new Set(levels.values())]
    .toSorted((one, other) => other - one)
    .map((level) => {
      const ids = [...levels].flatMap(([id, ownLevel]) => (ownLevel === level ? [id] : []));
      return {
        ids,
        level,
        name: generationName(
          level,
          ids.some((id) => direct.has(id)),
        ),
      };
    });
  const links = generations.map(
    ({ level, name }) =>
      `<button class="reading-button generation-link" type="button" data-generation-link="${level}">${escapedHtml(name.link)}</button>`,
  );
  const sections = generations.map((generation) => sectionHtml(generation, direct));
  return `<nav class="index" aria-label="${viewCopy.generations}">${links.join('')}</nav><div class="generations">${sections.join('')}</div>`;
}

function groupHtml(group: FamilyGroup, direct: ReadonlySet<string>): string {
  const { origin, people, side, title } = group;
  const originHtml =
    origin == null ? '' : `<small class="family-group-origin">${escapedHtml(origin)}</small>`;
  const columns = Math.min(COLUMNS, people.length);
  const phoneColumns = Math.min(PHONE_COLUMNS, people.length);
  return `<div class="family-group ${side ?? 'root'}" style="--column-count:${columns};--mobile-column-count:${phoneColumns}"><h3 class="family-group-title">${escapedHtml(title)}${originHtml}</h3><div class="family-group-people">${people.map((person) => personHtml(person, direct)).join('')}</div></div>`;
}

function personHtml({ id, note }: GroupPerson, direct: ReadonlySet<string>): string {
  const person = personOf(id);
  const lines = [cardYears(person), note].filter((line) => line.length > 0);
  const marks = [direct.has(id) ? ' direct' : '', isInConfirmation(id) ? '' : ' faded'].join('');
  return `<button class="reading-button person${marks}" type="button" data-person-row="${id}" title="${escapedHtml(person.name)}">${monogramHtml(id)}<span class="person-text"><b class="person-name">${escapedHtml(shortPersonName(person))}</b>${lines.map((line) => `<small class="person-line">${withCrossIcon(line)}</small>`).join('')}</span></button>`;
}

function sectionHtml({ ids, level, name }: Generation, direct: ReadonlySet<string>): string {
  const groups = familyGroups(ids, direct).map((group) => groupHtml(group, direct));
  return `<section class="generation" data-element="generation-${level}" data-level="${level}"><header class="generation-head"><h2 class="generation-title">${escapedHtml(name.heading)}</h2><span class="generation-count">${viewCopy.peopleCount(ids.length)}</span></header><div class="family-groups">${groups.join('')}</div></section>`;
}

type Generation = { ids: ReadonlyArray<string>; level: number; name: GenerationName };
