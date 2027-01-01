import type {
  AncestorOrigins,
  OriginPerson,
  OriginPlace,
} from '#source/client/family/ancestor-origins';
import type { ListSection } from '#source/client/windows/growing-list';
import { viewState } from '#source/client/app/view-state';
import { isViewer } from '#source/client/app/viewer';
import { HelpTopic, withHelpHtml } from '#source/client/controls/help-button';
import {
  OriginClue,
  PARENT_COUNT,
  totalShare,
  UNKNOWN_KEY,
  weakestChosenLevel,
} from '#source/client/family/ancestor-origins';
import { bloodKinship } from '#source/client/family/blood-kinship';
import { isGuest, personOf } from '#source/client/family/family-store';
import { monogramHtml } from '#source/client/family/monogram';
import { firstName } from '#source/client/family/names';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { BACK_ICON } from '#source/client/suggestions/suggestions-markup';
import { ancestorOriginTexts } from '#source/client/texts/ancestor-origin-texts';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import { Country } from '#source/client/texts/origin-texts';
import { sharePercentText } from '#source/client/texts/percent-texts';
import { progressTexts } from '#source/client/texts/progress-texts';
import { windowTitles } from '#source/client/texts/window-titles';
import { plainSection } from '#source/client/windows/growing-list';

const ARROW_ICON =
  '<svg aria-hidden="true" class="origin-arrow" fill="none" height="18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" viewBox="0 0 24 24" width="18"><path d="m9 5 7 7-7 7"/></svg>';
const CIRCLE_LENGTH = 100;
const GRANDPARENT_GENERATION_COUNT = 2;
const GREAT_GRANDPARENT_GENERATION_COUNT = 3;
const LARGEST_GAP_IN_PERCENT = 0.8;
const NAMED_PLACES = 2;
const SMALL_SLICE_PART_COUNT = 2;
const ROWS_START = '<ul class="suggestion-rows" data-rows>';
const countryClasses = new Map<string, string>([
  [Country.BRAZIL, 'origin-brazil'],
  [Country.FRANCE, 'origin-france'],
  [Country.ITALY, 'origin-italy'],
  [Country.PORTUGAL, 'origin-portugal'],
  [Country.SPAIN, 'origin-spain'],
]);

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
    unknown.share === 0 ? '' : bandHtml({ ...unknown, key: UNKNOWN_KEY }, 'origin-unknown'),
    reserved.share === 0 ? '' : reservedHtml(reserved),
    '</div>',
    `<p class="hint origin-filter">${countedLevels(weakestChosenLevel())}${isGuest() ? ` ${confidenceTexts.guestPath}` : ''}</p>`,
    `<div data-element="help-text-${HelpTopic.ORIGINS}" hidden>${helpTexts.map((text) => `<p>${text}</p>`).join('')}</div>`,
  ].join('');
}

export function placeSections(place: OriginPlace): ReadonlyArray<ListSection> {
  const { stopHint, unknownHint, unknownPart } = ancestorOriginTexts;
  const { key, path, people, places, share } = place;
  const isUnknown = key === UNKNOWN_KEY;
  const lead = `<h3 class="origin-place-title question-title"><span>${escapedHtml(placeName(place))}</span><span class="origin-percent">${sharePercentText(share)}</span></h3><p class="hint origin-hint">${isUnknown ? unknownHint : stopHint}</p>`;
  const groups = places.map((inner) => peopleSection(inner.name, peopleIn(inner), inner.share));
  const direct = totalShare(people);
  const isWhole = isUnknown || places.length === 0;
  return [
    plainSection(lead),
    groups,
    isWhole
      ? { closing: '</ul>', opening: ROWS_START, rows: rowsOf(people) }
      : peopleSection(path.length === 0 ? '' : unknownPart, people, direct),
  ].flat();
}

function bandHtml(place: OriginPlace, className: string): string {
  return `<button class="origin-band origin-opener ${className}" data-origin="${place.key}" type="button"><b class="origin-band-name">${escapedHtml(placeName(place))}</b><span class="origin-percent">${sharePercentText(place.share)}</span>${ARROW_ICON}</button>`;
}

function chartHtml({ countries, reserved, unknown }: AncestorOrigins): string {
  const slices = [
    countries.flatMap((country) =>
      partsOf(country).map((share) => ({ className: countryClass(country), share })),
    ),
    { className: 'origin-unknown', share: unknown.share },
    { className: 'origin-reserved', share: reserved.share },
  ]
    .flat()
    .filter(({ share }) => share > 0);
  let start = 0;
  const arcs = slices.map(({ className, share }) => {
    const length = share * CIRCLE_LENGTH;
    const gap =
      slices.length === 1 ? 0 : Math.min(LARGEST_GAP_IN_PERCENT, length / SMALL_SLICE_PART_COUNT);
    const shown = length - gap;
    const arc = `<circle class="origin-slice ${className}" cx="50" cy="50" fill="none" pathLength="${String(CIRCLE_LENGTH)}" r="42" stroke-dasharray="${String(shown)} ${String(CIRCLE_LENGTH - shown)}" stroke-dashoffset="${String(-start)}" stroke-width="15"/>`;
    start += length;
    return arc;
  });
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

function countryClass({ path }: OriginPlace): string {
  return countryClasses.get(path.at(0) ?? '') ?? 'origin-other';
}

function countryHtml(country: OriginPlace): string {
  const className = countryClass(country);
  const regions = country.places.map((region) => regionHtml(region, className));
  const rows = regions.length === 0 ? '' : `<ul class="origin-regions">${regions.join('')}</ul>`;
  return `<section>${bandHtml(country, className)}${rows}</section>`;
}

function legendHtml({ countries, reserved, unknown }: AncestorOrigins): string {
  const items = [
    countries.map((country) => ({
      className: countryClass(country),
      name: country.name,
      share: country.share,
    })),
    { className: 'origin-unknown', name: ancestorOriginTexts.unknown, share: unknown.share },
    { className: 'origin-reserved', name: ancestorOriginTexts.reserved, share: reserved.share },
  ]
    .flat()
    .flatMap(({ className, name, share }) =>
      share === 0
        ? []
        : [
            `<li class="origin-legend-item"><span aria-hidden="true" class="origin-dot ${className}"></span><span>${escapedHtml(name)}</span><b class="origin-percent">${sharePercentText(share)}</b></li>`,
          ],
    );
  return `<ul class="origin-legend">${items.join('')}</ul>`;
}

function partsOf({ people, places }: OriginPlace): ReadonlyArray<number> {
  const direct = totalShare(people);
  return [places.map(({ share }) => share), direct].flat();
}

function peopleIn({ people, places }: OriginPlace): ReadonlyArray<OriginPerson> {
  return [people, places.flatMap((place) => peopleIn(place))]
    .flat()
    .toSorted((one, other) => other.share - one.share);
}

function peopleSection(
  title: string,
  people: ReadonlyArray<OriginPerson>,
  share: number,
): ListSection {
  return {
    closing: '</ul></section>',
    opening: `<section class="question-section"><h3 class="question-section-title">${escapedHtml(title)} <small class="question-count">${sharePercentText(share)}</small></h3>${ROWS_START}`,
    rows: rowsOf(people),
  };
}

function placeName({ key, name }: OriginPlace): string {
  return key === UNKNOWN_KEY ? ancestorOriginTexts.unknown : name;
}

function regionHtml({ key, name, places, share }: OriginPlace, className: string): string {
  const named = places.slice(0, NAMED_PLACES).map((place) => place.name);
  const moreCount = places.length - named.length;
  const details = [named, moreCount > 0 ? ancestorOriginTexts.morePlaces(moreCount) : []].flat();
  const small =
    details.length === 0
      ? ''
      : `<small class="suggestion-detail">${escapedHtml(details.join(', ').replace(', +', ' +'))}</small>`;
  return `<li class="suggestion-item"><button class="origin-region" data-origin="${key}" type="button"><span aria-hidden="true" class="origin-dot ${className}"></span><span><b class="suggestion-title">${escapedHtml(name)}</b>${small}</span><span class="origin-percent">${sharePercentText(share)}</span>${ARROW_ICON}</button></li>`;
}

function reservedHtml({ share }: OriginPlace): string {
  return `<div class="origin-band origin-reserved"><b class="origin-band-name">${ancestorOriginTexts.reserved}</b><span class="origin-percent">${sharePercentText(share)}</span></div>`;
}

function rowHtml(person: OriginPerson): string {
  const { id, share } = person;
  const kinship = bloodKinship(viewState.rootId, id) ?? progressTexts.startPerson;
  return `<li class="suggestion-item"><button class="people-row suggestion-row" data-person-id="${escapedHtml(id)}" type="button">${monogramHtml(id)}<span class="who"><b class="suggestion-title who-name">${escapedHtml(personOf(id).name)}</b><small class="suggestion-detail">${escapedHtml(kinship)}</small><small class="suggestion-detail">${escapedHtml(clueText(person))}</small></span><span class="origin-percent">${sharePercentText(share)}</span></button></li>`;
}

function rowsOf(people: ReadonlyArray<OriginPerson>): ListSection['rows'] {
  return people.map((person) => (): string => rowHtml(person));
}
