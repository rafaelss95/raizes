import type {
  AncestorOrigins,
  OriginPerson,
  OriginPlace,
} from '#source/client/family/ancestor-origins';
import type { OriginGroup } from '#source/client/origins/origin-shares';
import type { ListSection } from '#source/client/windows/growing-list';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { HelpTopic, withHelpHtml } from '#source/client/controls/help-button';
import {
  OriginClue,
  PARENT_COUNT,
  UNKNOWN_KEY,
  weakestChosenLevel,
} from '#source/client/family/ancestor-origins';
import { bloodKinship } from '#source/client/family/blood-kinship';
import { isGuest, personOf } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import {
  CIRCLE_LENGTH,
  countryColor,
  OriginColor,
  originArcs,
  originLegend,
  peopleGroups,
  placeName,
  regionDetail,
} from '#source/client/origins/origin-shares';
import { escapedHtml } from '#source/client/page/dom';
import { BACK_ICON } from '#source/client/suggestions/suggestions-markup';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { sharePercentText } from '#source/client/texts/percent-texts';
import { progressTexts } from '#source/client/texts/progress-texts';
import { windowTitles } from '#source/client/texts/window-titles';
import { plainSection } from '#source/client/windows/growing-list';

const ARROW_ICON =
  '<svg aria-hidden="true" class="origin-arrow" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="m9 5 7 7-7 7"/></svg>';
const GRANDPARENT_GENERATION_COUNT = 2;
const GREAT_GRANDPARENT_GENERATION_COUNT = 3;
const ROWS_START = '<ul class="suggestion-rows" data-rows>';
export function originsHeadHtml(place: OriginPlace | null): string {
  return place == null
    ? `<h2 class="window-title">${windowTitles.origins}</h2>`
    : `<button class="suggestions-back" data-back type="button">${BACK_ICON}${windowTitles.origins}</button>`;
}

export function originsHtml(origins: AncestorOrigins): string {
  const { countries, reserved, unknown } = origins;
  const { countedLevels, disclaimer, help, helpLabel, title } = ancestorOriginTexts;
  const helpTexts = help(
    sharePercentText(PARENT_COUNT ** -GRANDPARENT_GENERATION_COUNT),
    sharePercentText(PARENT_COUNT ** -GREAT_GRANDPARENT_GENERATION_COUNT),
  );
  const { rootId } = viewState;
  const name = isViewer(rootId) ? null : escapedHtml(firstName(rootId));
  return [
    `<h3 class="question-title">${title(name)}</h3>`,
    `<div class="origin-summary">${chartHtml(origins)}${legendHtml(origins)}</div>`,
    `<p class="hint origin-disclaimer">${withHelpHtml(HelpTopic.ORIGINS, helpLabel, disclaimer)}</p>`,
    '<div class="origin-bands">',
    countries.map((country) => countryHtml(country)).join(''),
    unknown.share === 0 ? '' : bandHtml({ ...unknown, key: UNKNOWN_KEY }, OriginColor.UNKNOWN),
    reserved.share === 0 ? '' : reservedHtml(reserved),
    '</div>',
    `<p class="hint origin-filter">${countedLevels(weakestChosenLevel())}${isGuest() ? ` ${confidenceTexts.guestPath}` : ''}</p>`,
    `<div data-element="help-text-${HelpTopic.ORIGINS}" hidden>${helpTexts.map((text) => `<p>${text}</p>`).join('')}</div>`,
  ].join('');
}

export function placeSections(place: OriginPlace): ReadonlyArray<ListSection> {
  const { stopHint, unknownHint } = ancestorOriginTexts;
  const hint = place.key === UNKNOWN_KEY ? unknownHint : stopHint;
  const lead = `<h3 class="origin-place-title question-title"><span>${escapedHtml(placeName(place))}</span><span class="origin-percent">${sharePercentText(place.share)}</span></h3><p class="hint origin-hint">${hint}</p>`;
  return [plainSection(lead), peopleGroups(place).map((group) => groupSection(group))].flat();
}

function bandHtml(place: OriginPlace, color: OriginColor): string {
  return `<button class="origin-band origin-opener origin-${color}" data-origin="${place.key}" type="button"><b class="origin-band-name">${escapedHtml(placeName(place))}</b><span class="origin-percent">${sharePercentText(place.share)}</span>${ARROW_ICON}</button>`;
}

function chartHtml(origins: AncestorOrigins): string {
  const arcs = originArcs(origins).map(
    ({ color, length, start }) =>
      `<circle class="origin-slice origin-${color}" cx="50" cy="50" fill="none" pathLength="${String(CIRCLE_LENGTH)}" r="42" stroke-dasharray="${String(length)} ${String(CIRCLE_LENGTH - length)}" stroke-dashoffset="${String(-start)}" stroke-width="15"/>`,
  );
  return `<div class="origin-chart"><svg aria-label="${ancestorOriginTexts.chart}" class="origin-ring" role="img" viewBox="0 0 100 100">${arcs.join('')}</svg>${monogramHtml(viewState.rootId, 'origin-monogram')}</div>`;
}

function clueText({ childId, clue, id }: OriginPerson): string {
  switch (clue) {
    case OriginClue.BAPTISM:
    case OriginClue.BIRTH:
      return ancestorOriginTexts.clue(clue);
    case OriginClue.CHILD:
      return ancestorOriginTexts.childClue(
        byGender(childId ?? id, ancestorOriginTexts.childWords),
        firstName(childId ?? id),
      );
    case OriginClue.NONE:
    case OriginClue.RESERVED:
      return ancestorOriginTexts.clue(clue);
  }
}

function countryHtml(country: OriginPlace): string {
  const color = countryColor(country);
  const regions = country.places.map((region) => regionHtml(region, color));
  const rows = regions.length === 0 ? '' : `<ul class="origin-regions">${regions.join('')}</ul>`;
  return `<section>${bandHtml(country, color)}${rows}</section>`;
}

function groupSection({ people, share, title }: OriginGroup): ListSection {
  const rows = people.map((person) => (): string => rowHtml(person));
  return title == null
    ? { closing: '</ul>', opening: ROWS_START, rows }
    : {
        closing: '</ul></section>',
        opening: `<section class="question-section"><h3 class="question-section-title">${escapedHtml(title)} <small class="question-count">${sharePercentText(share)}</small></h3>${ROWS_START}`,
        rows,
      };
}

function legendHtml(origins: AncestorOrigins): string {
  const items = originLegend(origins).map(
    ({ color, name, share }) =>
      `<li class="origin-legend-item"><span aria-hidden="true" class="origin-dot origin-${color}"></span><span>${escapedHtml(name)}</span><b class="origin-percent">${sharePercentText(share)}</b></li>`,
  );
  return `<ul class="origin-legend">${items.join('')}</ul>`;
}

function regionHtml(region: OriginPlace, color: OriginColor): string {
  const detail = regionDetail(region);
  const small =
    detail.length === 0 ? '' : `<small class="suggestion-detail">${escapedHtml(detail)}</small>`;
  return `<li class="suggestion-item"><button class="origin-region" data-origin="${region.key}" type="button"><span aria-hidden="true" class="origin-dot origin-${color}"></span><span><b class="suggestion-title">${escapedHtml(region.name)}</b>${small}</span><span class="origin-percent">${sharePercentText(region.share)}</span>${ARROW_ICON}</button></li>`;
}

function reservedHtml({ share }: OriginPlace): string {
  return `<div class="origin-band origin-reserved"><b class="origin-band-name">${ancestorOriginTexts.reserved}</b><span class="origin-percent">${sharePercentText(share)}</span></div>`;
}

function rowHtml(person: OriginPerson): string {
  const { id, share } = person;
  const kinship = bloodKinship(viewState.rootId, id) ?? progressTexts.startPerson;
  return `<li class="suggestion-item"><button class="people-row suggestion-row" data-person-id="${escapedHtml(id)}" type="button">${monogramHtml(id)}<span class="who"><b class="suggestion-title who-name">${escapedHtml(personOf(id).name)}</b><small class="suggestion-detail">${escapedHtml(kinship)}</small><small class="suggestion-detail">${escapedHtml(clueText(person))}</small></span><span class="origin-percent">${sharePercentText(share)}</span></button></li>`;
}
