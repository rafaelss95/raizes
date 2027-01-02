import type { OpenWindows } from '#source/client/app/open-windows';
import { isAboutTab } from '#source/client/about/about-tabs';
import { WindowName } from '#source/client/app/open-windows';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import {
  ExportScreen,
  exportScreenOrNull,
  isFamilyScreen,
} from '#source/client/export/export-screens';
import { textPartOrNull } from '#source/client/family/document-text';
import { family, isGuest, isKnownPerson } from '#source/client/family/family-store';
import { isPeopleFilter } from '#source/client/people/people-filter';
import { pickedPartOf } from '#source/client/scenes/book/book-types';
import { reportKindOrNull } from '#source/client/scenes/family-reports/report-kind';
import { discoveriesValue, isStoriesValue } from '#source/client/stories/stories-tabs';

const PAIR_LENGTH = 2;
const ACCESS_SCREEN_PATTERN =
  /^(?:|log|new|profile-(?:administrator|family)|profiles|[\da-f]{12})$/u;
const CHOICES_PATTERN = /^[\w,-]{0,400}$/u;
const DISCOVERIES_KEY = 'discoveries';
const OLD_PROGRESS_VALUE = 'proof';
const OPTIONAL_DISTANCE_PATTERN = /^(?:|[1-9]\d?)$/u;
const OPTIONAL_ID_PATTERN = /^[\w-]{0,40}$/u;
const SHARE_KEY = 'share';
const familyWindows = new Set([
  WindowName.ACCESS,
  WindowName.ADMINISTRATION,
  WindowName.ALERTS,
  WindowName.BACKUPS,
  WindowName.BOOK,
  WindowName.CALENDAR,
  WindowName.CORRECTION,
  WindowName.DOSSIER,
  WindowName.EDIT,
  WindowName.FAILURES,
  WindowName.HISTORY,
  WindowName.HYPOTHESIS,
  WindowName.LEVEL_CHANGES,
  WindowName.NOTIFICATIONS,
  WindowName.RECOLLECTION,
  WindowName.PROPOSAL,
  WindowName.SUGGESTION,
  WindowName.SUGGESTIONS,
  WindowName.UNLINK,
  WindowName.WEEK_SUMMARY,
]);
const names = new Map<string, WindowName>([
  [DISCOVERIES_KEY, WindowName.STORIES],
  ['documents', WindowName.ARCHIVE],
  ['hypotheses', WindowName.QUESTIONS],
  ['mysteries', WindowName.QUESTIONS],
  ['research', WindowName.QUESTIONS],
  [SHARE_KEY, WindowName.EXPORT],
  ['sources', WindowName.ARCHIVE],
  ...Object.values(WindowName).map((name) => [name, name] as const),
]);
const checks = new Map<WindowName, ValueCheck>([
  [WindowName.ABOUT, isAboutTab],
  [WindowName.ABSENCE, isKnownPerson],
  [WindowName.ARCHIVE, (value): boolean => CHOICES_PATTERN.test(value)],
  [WindowName.ACCESS, (value): boolean => ACCESS_SCREEN_PATTERN.test(value)],
  [WindowName.BOOK, (value): boolean => value.length === 0 || pickedPartOf(value) != null],
  [WindowName.COMPARE, isDocumentPair],
  [WindowName.CORRECTION, isDocumentPart],
  [WindowName.DOCUMENT, isKnownDocument],
  [WindowName.DOSSIER, isOptionalPerson],
  [WindowName.EDIT, isOptionalPerson],
  [WindowName.EXPORT, isExportValue],
  [WindowName.GLOSSARY, isOptionalId],
  [WindowName.GODPARENT, (value): boolean => CHOICES_PATTERN.test(value)],
  [WindowName.HYPOTHESIS, (value): boolean => family().hypotheses.some(({ id }) => id === value)],
  [WindowName.ORIGINS, (value): boolean => CHOICES_PATTERN.test(value)],
  [WindowName.PEOPLE, isPeopleFilter],
  [WindowName.PHOTO, isKnownPerson],
  [WindowName.PROGRESS, isOptionalDistance],
  [WindowName.QUESTIONS, isOptionalIdList],
  [WindowName.REPORT, isReportValue],
  [WindowName.KINSHIP, (value): boolean => value.length === 0 || isKinshipPair(value)],
  [WindowName.STORIES, isStoriesValue],
  [WindowName.SUGGESTION, isOptionalPerson],
  [WindowName.SUGGESTIONS, isOptionalId],
  [WindowName.UNLINK, isKnownPerson],
]);

export function isFamilyWindow(name: WindowName): boolean {
  return familyWindows.has(name);
}

export function windowNamesIn(parameters: URLSearchParams): ReadonlyArray<WindowName> {
  return [...parameters.keys()].flatMap((key) => names.get(key) ?? []);
}

export function windowsIn(parameters: URLSearchParams): OpenWindows {
  const windows = new Map<WindowName, string>();
  for (const key of new Set(parameters.keys())) {
    const name = names.get(key);
    const value = currentValue(key, parameters.get(key) ?? '');
    if (name === WindowName.QUESTIONS && value === OLD_PROGRESS_VALUE) {
      windows.set(WindowName.PROGRESS, '');
    } else if (name != null && isWindowValue(name, value)) {
      windows.set(name, value);
    }
  }
  return windows;
}

function currentValue(key: string, written: string): string {
  if (key === DISCOVERIES_KEY) {
    return discoveriesValue(written);
  }
  return key === SHARE_KEY && written.length === 0 ? ExportScreen.IMAGE : written;
}

function isDocumentPair(value: string): boolean {
  const ids = value.length === 0 ? [] : value.split(VALUE_SEPARATOR);
  return (
    ids.length <= PAIR_LENGTH &&
    new Set(ids).size === ids.length &&
    ids.every((id) => isKnownDocument(id))
  );
}

function isDocumentPart(value: string): boolean {
  const [documentId = '', part = '', ...others] = value.split(VALUE_SEPARATOR);
  return isKnownDocument(documentId) && textPartOrNull(part) != null && others.length === 0;
}

function isExportValue(value: string): boolean {
  const screen = exportScreenOrNull(value);
  return screen != null && !(isGuest() && isFamilyScreen(screen));
}

function isKinshipPair(value: string): boolean {
  const ids = value.split(VALUE_SEPARATOR);
  return (
    ids.length <= PAIR_LENGTH &&
    new Set(ids).size === ids.length &&
    ids.every((id) => isKnownPerson(id))
  );
}

function isKnownDocument(value: string): boolean {
  return family().documents.some(({ id }) => id === value);
}

function isOptionalDistance(value: string): boolean {
  return OPTIONAL_DISTANCE_PATTERN.test(value);
}

function isOptionalId(value: string): boolean {
  return OPTIONAL_ID_PATTERN.test(value);
}

function isOptionalIdList(value: string): boolean {
  return value.split(VALUE_SEPARATOR).every((id) => isOptionalId(id));
}

function isOptionalPerson(value: string): boolean {
  return value.length === 0 || isKnownPerson(value);
}

function isReportValue(value: string): boolean {
  const [kind = '', ...ids] = value.split(VALUE_SEPARATOR);
  const [personId = null] = ids;
  return (
    reportKindOrNull(kind) != null &&
    ids.length <= PAIR_LENGTH &&
    (personId == null || isKnownPerson(personId))
  );
}

function isWindowValue(name: WindowName, value: string): boolean {
  return !(isGuest() && isFamilyWindow(name)) && (checks.get(name)?.(value) ?? value.length === 0);
}

type ValueCheck = (value: string) => boolean;
