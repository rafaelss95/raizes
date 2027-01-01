import type { MapSheet } from '#source/client/app/view-state';
import type { LifeEvent } from '#source/client/family/life-events';
import type { ShownPlaces } from '#source/client/scenes/map/map-types';
import { MapSheetKind, viewState } from '#source/client/app/view-state';
import { branchesOf, branchName } from '#source/client/family/branches';
import { personOf } from '#source/client/family/family-store';
import { LifeFact } from '#source/client/family/family-types';
import { kinshipLabel } from '#source/client/family/kinship';
import { lifeEvents } from '#source/client/family/life-events';
import { escapedHtml } from '#source/client/page/dom';
import { placeOf } from '#source/client/scenes/journey/map-geometry';
import { placeName, placeRegion } from '#source/client/scenes/map/map-groups';
import {
  byName,
  peopleWithoutDate,
  peopleWithoutPlace,
  sideColor,
  sideOf,
  travelStops,
} from '#source/client/scenes/map/map-people';
import { mapCopy } from '#source/client/texts/map-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const ARROW_ICON =
  '<svg aria-hidden="true" class="map-row-arrow" fill="none" height="16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" viewBox="0 0 24 24" width="16"><path d="M9 5l7 7-7 7"/></svg>';
const FAMILY_TAG = ` <span class="map-tag map-tag-family">${mapCopy.familyTold}</span>`;
const NAME_SEPARATOR = ' · ';
const PROBABLE_PLACE_TAG = ` <span class="map-tag">${mapCopy.probablePlace}</span>`;
const PROBABLY_HERE_NOTE = `<small class="map-event-place map-row-detail">${mapCopy.probablyHere}</small>`;

export function sheetContent({ id, kind }: MapSheet, places: ShownPlaces): SheetContent {
  switch (kind) {
    case MapSheetKind.OFF_MAP:
      return offMapContent();
    case MapSheetKind.PLACE:
      return placeContent(id, places);
    case MapSheetKind.PLACES:
      return placesContent(places);
    case MapSheetKind.ROUTE:
      return routeContent(id);
  }
}

function colorStyle(personIds: Iterable<string>): string {
  return `style="--pin-color: var(${sideColor(sideOf(personIds))})"`;
}

function eventHtml(personId: string, event: LifeEvent): string {
  const { detail, fact, isProbable, label } = event;
  const text = [label, momentText(event)].filter((part) => part.length > 0).join(', ');
  const doubt = fact == null ? PROBABLY_HERE_NOTE : PROBABLE_PLACE_TAG;
  const told = isToldByFamily(personId, fact) ? FAMILY_TAG : '';
  const place =
    detail.length === 0
      ? ''
      : `<small class="map-event-place map-row-detail">${escapedHtml(detail)}</small>`;
  return `<span class="map-event">${escapedHtml(text)}${isProbable ? doubt : ''}${told}${place}</span>`;
}

function eventsHtml(personId: string, events: ReadonlyArray<LifeEvent>): string {
  return events.map((event) => eventHtml(personId, event)).join('');
}

function firstYear(events: ReadonlyArray<LifeEvent>): number {
  return Math.min(...events.map(({ year }) => year ?? Number.MAX_SAFE_INTEGER));
}

function isFamilyText(text = ''): boolean {
  return panelCopy.isToldByFamily(text);
}

function isToldByFamily(personId: string, fact: LifeFact | null): boolean {
  switch (fact) {
    case LifeFact.BAPTISM:
    case LifeFact.BIRTH:
      return fact === LifeFact.BIRTH && isFamilyText(personOf(personId).birth);
    case LifeFact.BURIAL:
    case LifeFact.DEATH:
      return isFamilyText(personOf(personId).death);
    case LifeFact.LATER_MARRIAGE:
    case LifeFact.MARRIAGE:
    case null:
      return false;
  }
}

function momentText({ date, fact, year }: LifeEvent): string {
  if (date.length > 0 || fact == null) {
    return date;
  }
  return year == null ? mapCopy.undated : String(year);
}

function offMapContent(): SheetContent {
  const undated = peopleWithoutDate();
  const unknown = peopleWithoutPlace();
  const undatedRows = undated.map((id) =>
    personRow(
      id,
      lifeEvents(id).filter(({ year }) => year == null),
    ),
  );
  const unknownRows = unknown.map((id) => personRow(id, []));
  const headingHtml = (text: string): string =>
    undated.length === 0 ? '' : `<h3 class="map-sheet-heading">${text}</h3>`;
  return {
    detail: mapCopy.withoutKnownPlace(mapCopy.people(unknown.length)),
    html: [
      headingHtml(mapCopy.undatedHeading),
      undatedRows,
      headingHtml(mapCopy.unknownHeading),
      unknownRows.length === 0
        ? `<p class="map-sheet-note">${mapCopy.emptyOffMap}</p>`
        : unknownRows,
    ]
      .flat()
      .join(''),
    title: mapCopy.offMap,
  };
}

function personRow(personId: string, events: ReadonlyArray<LifeEvent>): string {
  const { name } = personOf(personId);
  return `<button class="map-row" data-route="${escapedHtml(personId)}" type="button" ${colorStyle([personId])}><span class="map-dot"></span><span class="map-row-text"><strong class="map-row-name">${escapedHtml(name)}</strong><small class="map-row-detail">${escapedHtml(kinshipLabel(viewState.rootId, personId))}</small>${eventsHtml(personId, events)}</span>${ARROW_ICON}</button>`;
}

function placeContent(placeId: string, places: ShownPlaces): SheetContent {
  const visits = [...(places.get(placeId)?.visits ?? [])]
    .map(([personId, events]) => ({ events, personId, year: firstYear(events) }))
    .toSorted((one, other) => one.year - other.year || byName(one.personId, other.personId));
  return {
    detail: summary([
      regionNote(placeId),
      mapCopy.people(visits.length),
      yearsText(visits.flatMap(({ events }) => events)),
    ]),
    html:
      visits.map(({ events, personId }) => personRow(personId, events)).join('') ||
      `<p class="map-sheet-note">${mapCopy.emptyPlace}</p>`,
    title: placeName(placeId),
  };
}

function placeRow(placeId: string, places: ShownPlaces): string {
  const { isProbable = false, visits = new Map<string, ReadonlyArray<LifeEvent>>() } =
    places.get(placeId) ?? {};
  const tag = isProbable ? PROBABLE_PLACE_TAG : '';
  const detail = summary([
    regionNote(placeId),
    mapCopy.people(visits.size),
    yearsText([...visits.values()].flat()),
  ]);
  return `<button class="map-row" data-place="${escapedHtml(placeId)}" type="button" ${colorStyle(visits.keys())}><span class="map-dot"></span><span class="map-row-text"><strong class="map-row-name">${escapedHtml(placeName(placeId))}${tag}</strong><small class="map-row-detail">${escapedHtml(detail)}</small></span>${ARROW_ICON}</button>`;
}

function placesContent(places: ShownPlaces): SheetContent {
  const countAt = (placeId: string): number => places.get(placeId)?.visits.size ?? 0;
  const sorted = [...places.keys()].toSorted(
    (one, other) =>
      countAt(other) - countAt(one) || placeName(one).localeCompare(placeName(other), 'pt-BR'),
  );
  return {
    detail: mapCopy.withFilters(mapCopy.placesCount(sorted.length)),
    html: sorted.map((placeId) => placeRow(placeId, places)).join(''),
    title: mapCopy.places,
  };
}

function regionNote(placeId: string): string {
  const region = placeRegion(placeId);
  return region === placeOf(placeId).name ? '' : region;
}

function routeContent(personId: string): SheetContent {
  const rows = travelStops(personId).map(
    ({ events, placeId }, index) =>
      `<button class="map-row map-stop" data-place="${escapedHtml(placeId)}" type="button" ${colorStyle([personId])}><span class="map-stop-number">${index + 1}</span><span class="map-row-text"><strong class="map-row-name">${escapedHtml(placeName(placeId))}</strong>${stopNoteHtml(regionNote(placeId))}${eventsHtml(personId, events)}</span>${ARROW_ICON}</button>`,
  );
  const branches = (branchesOf(personId) ?? []).map((branch) => branchName(branch));
  return {
    detail: summary([kinshipLabel(viewState.rootId, personId), mapCopy.joined(branches)]),
    html: rows.join('') || `<p class="map-sheet-note">${mapCopy.unknownPlace}</p>`,
    title: personOf(personId).name,
  };
}

function stopNoteHtml(note: string): string {
  return note.length === 0 ? '' : `<small class="map-row-detail">${escapedHtml(note)}</small>`;
}

function summary(parts: ReadonlyArray<string>): string {
  return parts.filter((part) => part.length > 0).join(NAME_SEPARATOR);
}

function yearsText(events: ReadonlyArray<LifeEvent>): string {
  const years = events.flatMap(({ year }) => year ?? []);
  return years.length === 0 ? '' : mapCopy.years(Math.min(...years), Math.max(...years));
}

export type SheetContent = { detail: string; html: string; title: string };
