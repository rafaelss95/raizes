import type { Person } from '#source/client/family/family-types';
import { canEditPerson } from '#source/client/access/edit-right';
import { viewState } from '#source/client/app/view-state';
import { cardYears } from '#source/client/family/card-dates';
import { countWithWord } from '#source/client/family/count-words';
import { personOf } from '#source/client/family/family-store';
import { FamilySide, LifeFact } from '#source/client/family/family-types';
import { kinshipLabel } from '#source/client/family/kinship';
import { isWeakLink, isWeakLinkBetween } from '#source/client/family/link-level';
import { weakLinkWords } from '#source/client/family/link-words';
import { monogramHtml } from '#source/client/family/monogram';
import { nameWithSurname, shortPersonName } from '#source/client/family/names';
import { areFormerSpouses, childIds, coupleIds } from '#source/client/family/relatives';
import { withCrossIcon } from '#source/client/page/cross-icon';
import { escapedHtml } from '#source/client/page/dom';
import { factPlace } from '#source/client/panel/place-lines';
import { panelCopy } from '#source/client/texts/panel-texts';
import { viewCopy } from '#source/client/texts/view-texts';
import { trailTo } from '#source/client/views/family-trail';
import { halfSiblingLabel, siblingGroup } from '#source/client/views/siblings';
import { unionText } from '#source/client/views/union-words';

const MANY_NEIGHBORS = 3;
const NEIGHBORS_BESIDE = 3;
const ROW_CHILDREN = 4;
const WEAK_FLAG = ' weak-parentage';

export function portraitHtml(id: string): string {
  const person = personOf(id);
  return `<div class="portrait" data-part="portrait">${trailHtml(id) ?? ''}<div class="parents${isWeakLink(id) ? WEAK_FLAG : ''}">${parentHtml(person, FamilySide.FATHER)}${parentHtml(person, FamilySide.MOTHER)}</div>${siblingsHtml(id)}${centerHtml(person)}${childrenHtml(id) ?? ''}</div>`;
}

function centerHtml(person: Person): string {
  const years = cardYears(person);
  const birthPlaces = (person.places ?? []).filter(({ fact }) => fact === LifeFact.BIRTH);
  const facts = [years, factPlace(birthPlaces, panelCopy.birth, years).text].filter(
    (fact) => fact.length > 0,
  );
  const words = weakLinkWords(person.id);
  const link = words == null ? '' : `<span class="link-note">${words}</span>`;
  return `<article class="center"><em class="center-kinship">${escapedHtml(kinshipLabel(viewState.rootId, person.id))}</em><h2 class="center-name">${escapedHtml(person.name)}</h2><span class="when">${withCrossIcon(facts.join(' · '))}</span>${link}${partnersHtml(person.id)}<button class="reading-button see-person" type="button" data-person-row="${person.id}">${viewCopy.seePerson}</button></article>`;
}

function childrenHtml(id: string): string | null {
  const children = childIds(id);
  if (children.length === 0) {
    return null;
  }
  const isInRow = children.length <= ROW_CHILDREN;
  const count = escapedHtml(countWithWord(children, ...viewCopy.children));
  const figures = children.map((child) =>
    figureHtml(
      child,
      isWeakLinkBetween(id, child) ? `child${WEAK_FLAG}` : 'child',
      kinshipOf(child),
    ),
  );
  return `<div class="children ${isInRow ? 'in-row' : 'in-grid'}" data-part="children">${isInRow ? '' : `<h3 class="children-count">${count}</h3>`}<div class="children-figures">${figures.join('')}</div></div>`;
}

function figureHtml(id: string, className: string, note: string): string {
  const person = personOf(id);
  const words = weakLinkWords(id);
  const spoken = words == null ? '' : `<span class="spoken">, ${words}</span>`;
  const noteHtml = note.length === 0 ? '' : `<em class="figure-note">${escapedHtml(note)}</em>`;
  return `<button class="reading-button figure ${className}" type="button" data-focus="${id}" title="${escapedHtml(person.name)}">${monogramHtml(id)}<b class="figure-name">${escapedHtml(shortPersonName(person))}</b>${noteHtml}<small class="figure-years">${withCrossIcon(cardYears(person))}</small>${spoken}</button>`;
}

function kinshipOf(id: string): string {
  return kinshipLabel(viewState.rootId, id);
}

function parentHtml(person: Person, side: FamilySide): string {
  const parentId = person[side];
  return parentId == null
    ? vacancyHtml(person.id, viewCopy[side])
    : figureHtml(parentId, side, kinshipOf(parentId));
}

function partnersHtml(id: string): string {
  const partners = coupleIds(id).toSorted(
    (one, other) => Number(areFormerSpouses(id, one)) - Number(areFormerSpouses(id, other)),
  );
  return partners
    .map(
      (partner) =>
        `<p class="partner-line">${unionText(id, partner)}<button class="reading-button partner-link" type="button" data-focus="${partner}" title="${escapedHtml(personOf(partner).name)}">${escapedHtml(nameWithSurname(partner))}</button></p>`,
    )
    .join('');
}

function pointsHtml(place: number, count: number): string | null {
  if (count === 1) {
    return null;
  }
  const points = [...Array.from({ length: count }).keys()].map(
    (index) => `<i class="sibling-dot${index === place ? ' here' : ''}"></i>`,
  );
  return `<div class="points" aria-label="${viewCopy.siblingPlace(place + 1, count)}">${points.join('')}</div>`;
}

function siblingsHtml(id: string): string {
  const siblings = siblingGroup(id);
  const place = siblings.indexOf(id);
  const before = siblings.slice(Math.max(0, place - NEIGHBORS_BESIDE), place);
  const after = siblings.slice(place + 1, place + 1 + NEIGHBORS_BESIDE);
  const following = siblings.length - place - 1;
  const neighborHtml = (sibling: string, distance: number): string =>
    figureHtml(sibling, `neighbor distance-${distance}`, halfSiblingLabel(id, sibling));
  const classes = [
    'siblings',
    before.length > 0 ? 'some-before' : '',
    after.length > 0 ? 'some-after' : '',
    place > 1 ? 'more-before' : '',
    following > 1 ? 'more-after' : '',
    place > MANY_NEIGHBORS ? 'many-before' : '',
    following > MANY_NEIGHBORS ? 'many-after' : '',
  ].filter((className) => className.length > 0);
  return `<div class="${classes.join(' ')}" style="--before-count:${before.length};--after-count:${after.length}"><div class="side before">${before.map((sibling, index) => neighborHtml(sibling, before.length - index)).join('')}</div><div class="middle">${monogramHtml(id, 'larger')}${pointsHtml(place, siblings.length) ?? ''}</div><div class="side after">${after.map((sibling, index) => neighborHtml(sibling, index + 1)).join('')}</div></div>`;
}

function trailHtml(id: string): string | null {
  const steps = trailTo(viewState.rootId, id);
  if (steps.length === 1) {
    return null;
  }
  const links = steps.map((step, index) => {
    const label = escapedHtml(kinshipOf(step));
    return index === steps.length - 1
      ? `<b class="trail-here" aria-current="true">${label}</b>`
      : `<button class="reading-button trail-step" type="button" data-focus="${step}">${label}</button><span aria-hidden="true">&rsaquo;</span>`;
  });
  return `<nav class="trail" aria-label="${viewCopy.trail}">${links.join('')}</nav>`;
}

function vacancyHtml(id: string, word: string): string {
  return `<button class="reading-button figure empty" type="button" data-suggest="${id}"><span class="monogram" aria-hidden="true">?</span><b class="figure-name">${word}</b><em class="figure-note">${canEditPerson(id) ? viewCopy.add : viewCopy.suggest}</em></button>`;
}
