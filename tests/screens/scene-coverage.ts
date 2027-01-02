import { globSync } from 'node:fs';
import { WindowName } from '#source/client/app/open-windows';
import { MapSheetKind, Reach, ViewId } from '#source/client/app/view-state';
import { windowNamesIn } from '#source/client/app/window-address';
import { ExportScreen } from '#source/client/export/export-screens';
import { TextSize } from '#source/client/page/text-size';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import { StoriesTab } from '#source/client/stories/stories-tabs';
import { escapeWindows, windowsWithoutEscape } from '#tests/screens/escape-windows';
import { films } from '#tests/screens/films';
import { sceneName } from '#tests/screens/scene-name';
import { isShared } from '#tests/screens/scene-tag';
import { scenes } from '#tests/screens/scenes';
import { PICTURE_CACHE_FOLDER } from '#tests/screens/stored-pictures';
import { VisitorRole } from '#tests/screens/visitor-role';

const ADDRESS_MARKS_PATTERN = /[,=]/u;
const sharedScenes = scenes.filter((scene) => isShared(scene));
const searches = sharedScenes.map(({ address }) => new URLSearchParams(address));
const usualValues = new Set<string>([
  ExportScreen.HOME,
  Reach.DIRECT,
  StoriesTab.BEST,
  TextSize.NORMAL,
  ViewId.CANOPY,
  VisitorRole.OWNER,
]);

export function forgottenPictures(): ReadonlyArray<string> {
  const expected = new Set(expectedPictures());
  return storedNames().filter((name) => !expected.has(name));
}

export function missingPictures(): ReadonlyArray<string> {
  const stored = new Set(storedNames());
  return expectedPictures().filter((name) => !stored.has(name));
}

export function repeatedNames(): ReadonlyArray<string> {
  const names = scenes.map((scene) => sceneName(scene));
  return names.filter((name, index) => names.indexOf(name) !== index);
}

export function missingParts(): ReadonlyArray<string> {
  const roles = scenes.flatMap(({ role }) => role ?? []);
  const storedTexts = scenes.flatMap(({ stored = {} }) => Object.values(stored));
  const keys = searches.flatMap((search) => [...search.keys()]);
  const windowNames = searches.flatMap((search) => windowNamesIn(search));
  return [
    missingFrom(Object.values(WindowName), windowNames),
    missingFrom(Object.values(MapSheetKind), keys),
    missingFrom(Object.values(ViewId), valuesOf('view')),
    missingFrom(Object.values(Reach), valuesOf('reach')),
    missingFrom(Object.values(ExportScreen), valuesOf('export')),
    missingFrom(Object.values(StoriesTab), valuesOf('stories')),
    missingFrom(Object.values(ReportKind), valuesOf('report')),
    missingFrom(Object.values(VisitorRole), roles),
    missingFrom(Object.values(TextSize), storedTexts),
  ].flat();
}

export function keylessWindows(): ReadonlyArray<string> {
  const closed = escapeWindows.flatMap((address) => firstWord(address));
  return missingFrom(Object.values(WindowName), [closed, [...windowsWithoutEscape]].flat());
}

function expectedPictures(): ReadonlyArray<string> {
  const filmNames = films.map(({ name }) => `film-${name}.png`);
  return [
    scenes.flatMap((scene) => filesOf('phone', sceneName(scene))),
    sharedScenes.flatMap((scene) => filesOf('desktop', sceneName(scene))),
    sharedScenes.flatMap((scene) => filesOf('night', sceneName(scene))),
    ['desktop', 'phone'].flatMap((screen) => filmNames.map((name) => `${screen}/${name}`)),
  ].flat();
}

function filesOf(screen: string, name: string): ReadonlyArray<string> {
  return [`${screen}/${name}.png`, `${screen}/${name}.txt`];
}

function firstWord(text: string): string {
  const [word = ''] = text.split(ADDRESS_MARKS_PATTERN);
  return word;
}

function missingFrom(
  known: ReadonlyArray<string>,
  shown: ReadonlyArray<string>,
): ReadonlyArray<string> {
  const names = new Set(shown);
  return known.filter((name) => !usualValues.has(name) && !names.has(name));
}

function storedNames(): ReadonlyArray<string> {
  return globSync('**/*.{png,txt}', { cwd: PICTURE_CACHE_FOLDER });
}

function valuesOf(key: string): ReadonlyArray<string> {
  return searches.flatMap((search) => firstWord(search.get(key) ?? ''));
}
