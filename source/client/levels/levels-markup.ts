import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import { findPerson } from '#source/client/family/family-store';
import { linkDoubt, siblingNote } from '#source/client/family/link-doubt';
import { parentageLevel, weakSiblingLevel } from '#source/client/family/link-level';
import { firstName } from '#source/client/family/names';
import { firmestFirst } from '#source/client/family/path-level';
import { siblingsWithoutParents } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelTexts } from '#source/client/texts/level-texts';

export function levelButtonHtml(personId: string, level: LinkLevel, words: string): string {
  return `<button class="level-button" data-levels="${personId}" type="button">${levelLineHtml(level)}<b class="link-level-name">${words}</b><span class="spoken">${levelTexts.explain}</span><span aria-hidden="true" class="level-mark">?</span></button>`;
}

export function levelsHtml(personId: string): string {
  const person = findPerson(personId);
  const told = person == null ? null : toldLevel(person);
  const rows = firmestFirst.map((level) => rowHtml(level, level === told ? person : null)).join('');
  return `<p class="level-intro">${levelTexts.intro}</p><ul class="level-items">${rows}</ul><p class="level-intro">${levelTexts.weakest}</p>`;
}

function levelLineHtml(level: LinkLevel): string {
  return `<span aria-hidden="true" class="level-line" data-level="${level}"></span>`;
}

function reasonHtml(person: Person): string {
  const { id } = person;
  const note = siblingNote(person);
  const isAboutSiblings = parentageLevel(id) == null && note != null;
  const doubt = isAboutSiblings ? confidenceTexts.doubtIn(note) : linkDoubt(person);
  const name = firstName(id);
  const title = isAboutSiblings ? levelTexts.siblingsOf(name) : levelTexts.parentsOf(name);
  const { missing = '', reason = '' } = doubt ?? {};
  const details = [
    reason.length === 0 ? [] : reason,
    missing.length === 0 ? [] : levelTexts.missing(missing),
  ].flat();
  const text = details.length === 0 ? '' : ` ${escapedHtml(details.join(' '))}`;
  return `<p class="level-reason"><b class="link-reason-title">${escapedHtml(title)}</b>${text}</p>`;
}

function rowHtml(level: LinkLevel, person: Person | null): string {
  const chosen = person == null ? '' : ' data-chosen="true"';
  const reason = person == null ? '' : reasonHtml(person);
  return `<li class="level-item"${chosen}>${levelLineHtml(level)}<div><b class="level-name">${confidenceTexts.levels[level]}</b><p class="level-meaning">${levelTexts.meanings[level]}</p>${reason}</div></li>`;
}

function toldLevel({ id }: Person): LinkLevel | null {
  const ofSiblings = siblingsWithoutParents(id).flatMap(
    (siblingId) => weakSiblingLevel(id, siblingId) ?? [],
  );
  return parentageLevel(id) ?? ofSiblings.at(0) ?? null;
}
