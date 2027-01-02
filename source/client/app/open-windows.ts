import { Store } from '#source/client/app/store';

export enum WindowName {
  ABOUT = 'about',
  ABSENCE = 'absence',
  ACCESS = 'access',
  ADMINISTRATION = 'administration',
  ALERTS = 'alerts',
  APPEARANCE = 'appearance',
  ARCHIVE = 'archive',
  BACKUPS = 'backups',
  BOOK = 'book',
  CALENDAR = 'calendar',
  COMPARE = 'compare',
  CORRECTION = 'correction',
  DATES = 'dates',
  DOCUMENT = 'document',
  DOSSIER = 'dossier',
  DOTS = 'dots',
  EDIT = 'edit',
  EXPORT = 'export',
  FAILURES = 'failures',
  FILTERS = 'filters',
  GLOSSARY = 'glossary',
  GODPARENT = 'godparent',
  HISTORY = 'history',
  HYPOTHESIS = 'hypothesis',
  JOURNEY = 'journey',
  KINSHIP = 'kinship',
  LEVEL_CHANGES = 'level-changes',
  LINEAGE = 'lineage',
  LIVES = 'lives',
  NOTIFICATIONS = 'notifications',
  OPENING = 'opening',
  ORIGINS = 'origins',
  PEOPLE = 'people',
  PHOTO = 'photo',
  PROGRESS = 'progress',
  PROPOSAL = 'proposal',
  QUESTIONS = 'questions',
  RECOLLECTION = 'recollection',
  REPORT = 'report',
  SEARCH = 'search',
  STORIES = 'stories',
  SUGGESTION = 'suggestion',
  SUGGESTIONS = 'suggestions',
  TIMELINE = 'timeline',
  TOUR = 'tour',
  UNLINK = 'unlink',
  VIEW_AS = 'view-as',
  WEEK_SUMMARY = 'week-summary',
}

export const openWindowsStore = new Store<OpenWindows>(new Map());
const routes = new Map<WindowName, WindowRoute>();
const watching: Watching = { onChange: null };

export function closedWindow(name: WindowName): void {
  const opened = new Map(openWindows());
  if (opened.delete(name)) {
    openWindowsStore.change(opened);
    watching.onChange?.();
  }
}

export function closeWindow(name: WindowName): void {
  routes.get(name)?.close();
}

export function openedWindow(name: WindowName, value = ''): void {
  if (openWindows().get(name) === value) {
    return;
  }
  openWindowsStore.change(new Map(openWindows()).set(name, value));
  watching.onChange?.();
}

export function openWindows(): OpenWindows {
  return openWindowsStore.current();
}

export function registerWindow(name: WindowName, route: WindowRoute): void {
  routes.set(name, route);
}

export function showWindow(name: WindowName, value: string): void {
  routes.get(name)?.open(value);
}

export function showWindows(wanted: OpenWindows): void {
  for (const name of [...openWindows().keys()].toReversed()) {
    if (wanted.has(name)) {
      continue;
    }
    routes.get(name)?.close();
  }
  for (const [name, value] of wanted) {
    if (openWindows().get(name) === value) {
      continue;
    }
    routes.get(name)?.open(value);
  }
}

export function watchWindows(onChange: () => void): void {
  openWindowsStore.change(new Map());
  watching.onChange = onChange;
}

export type OpenWindows = ReadonlyMap<WindowName, string>;

type Watching = { onChange: (() => void) | null };

type WindowRoute = { close: () => void; open: (value: string) => void };
