import type { Person } from '#source/client/family/family-types';
import type { LinkLevel } from '#source/client/family/link-level';
import { findPerson } from '#source/client/family/family-store';
import { firmestFirst } from '#source/client/family/path-level';
import { levelReason, toldLevel } from '#source/client/levels/level-reason';
import { shownLevelChanges } from '#source/client/levels/shown-level-changes';
import { levelLineHtml } from '#source/client/levels/told-level';
import { escapedHtml } from '#source/client/page/dom';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { levelTexts } from '#source/client/texts/level-texts';

function changesLinkHtml(): string {
  return shownLevelChanges().length === 0
    ? ''
    : `<button class="button" data-level-changes type="button">${levelMoveTexts.see}</button>`;
}

export function levelsHtml(personId: string): string {
  const person = findPerson(personId);
  const told = person == null ? null : toldLevel(person);
  const rows = firmestFirst.map((level) => rowHtml(level, level === told ? person : null)).join('');
  return `<p class="level-intro">${levelTexts.intro}</p><ul class="level-items">${rows}</ul><p class="level-intro">${levelTexts.weakest}</p>${changesLinkHtml()}`;
}

function reasonHtml(person: Person): string {
  const { text, title } = levelReason(person);
  const words = text.length === 0 ? '' : ` ${escapedHtml(text)}`;
  return `<p class="level-reason"><b class="link-reason-title">${escapedHtml(title)}</b>${words}</p>`;
}

function rowHtml(level: LinkLevel, person: Person | null): string {
  const chosen = person == null ? '' : ' data-chosen="true"';
  const reason = person == null ? '' : reasonHtml(person);
  return `<li class="level-item"${chosen}>${levelLineHtml(level)}<div><b class="level-name">${confidenceTexts.levels[level]}</b><p class="level-meaning">${levelTexts.meanings[level]}</p>${reason}</div></li>`;
}
