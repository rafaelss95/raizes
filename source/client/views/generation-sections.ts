import type { GenerationName } from '#source/client/texts/view-texts';
import type { FamilyGroup, GroupPerson } from '#source/client/views/generation-groups';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { cardYears } from '#source/client/family/card-dates';
import { personOf } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName, shortPersonName } from '#source/client/family/names';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { viewCopy } from '#source/client/texts/view-texts';
import { directRelatives, familyGroups } from '#source/client/views/generation-groups';
import { visibleLevels } from '#source/client/views/generation-levels';

const COLUMNS = 4;
const PHONE_COLUMNS = 2;

export function generationsHtml(): string {
  const levels = visibleLevels();
  const direct = directRelatives(viewState.rootId);
  const generations = [...new Set(levels.values())]
    .toSorted((one, other) => other - one)
    .map((level) => {
      const ids = [...levels].flatMap(([id, ownLevel]) => (ownLevel === level ? [id] : []));
      return {
        ids,
        level,
        name: nameOf(
          level,
          ids.some((id) => direct.has(id)),
        ),
      };
    });
  const links = generations.map(
    ({ level, name }) =>
      `<button type="button" data-generation-link="${level}">${escapedHtml(name.link)}</button>`,
  );
  const sections = generations.map((generation) => sectionHtml(generation, direct));
  return `<nav class="index" aria-label="${viewCopy.generations}">${links.join('')}</nav><div class="generations">${sections.join('')}</div>`;
}

function groupHtml(group: FamilyGroup, direct: ReadonlySet<string>): string {
  const { origin, people, side, title } = group;
  const originHtml = origin == null ? '' : `<small>${escapedHtml(origin)}</small>`;
  const columns = Math.min(COLUMNS, people.length);
  const phoneColumns = Math.min(PHONE_COLUMNS, people.length);
  return `<div class="family-group ${side ?? 'root'}" style="--column-count:${columns};--mobile-column-count:${phoneColumns}"><h3>${escapedHtml(title)}${originHtml}</h3><div>${people.map((person) => personHtml(person, direct)).join('')}</div></div>`;
}

function nameOf(level: number, hasDirectRelatives: boolean): GenerationName {
  const younger = hasDirectRelatives ? viewCopy.descendantGeneration(-level) : null;
  if (level < 0) {
    return younger ?? viewCopy.youngerGeneration;
  }
  return level === 0 ? rootGeneration() : viewCopy.elderGeneration(level);
}

function personHtml({ id, note }: GroupPerson, direct: ReadonlySet<string>): string {
  const person = personOf(id);
  const lines = [cardYears(person), note].filter((line) => line.length > 0);
  return `<button class="person${direct.has(id) ? ' direct' : ''}" type="button" data-person-row="${id}" title="${escapedHtml(person.name)}">${monogramHtml(id)}<span><b>${escapedHtml(shortPersonName(person))}</b>${lines.map((line) => `<small>${withCrossIcon(line)}</small>`).join('')}</span></button>`;
}

function rootGeneration(): GenerationName {
  const { rootId } = viewState;
  return isViewer(rootId) ? viewCopy.viewerGeneration : viewCopy.rootGeneration(firstName(rootId));
}

function sectionHtml({ ids, level, name }: Generation, direct: ReadonlySet<string>): string {
  const groups = familyGroups(ids, direct).map((group) => groupHtml(group, direct));
  return `<section class="generation" data-element="generation-${level}" data-level="${level}"><header><h2>${escapedHtml(name.heading)}</h2><span>${viewCopy.peopleCount(ids.length)}</span></header><div class="family-groups">${groups.join('')}</div></section>`;
}

type Generation = { ids: ReadonlyArray<string>; level: number; name: GenerationName };
