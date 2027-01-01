export enum WindowName {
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

const opened = new Map<WindowName, string>();
const routes = new Map<WindowName, WindowRoute>();
const watching: Watching = { onChange: null };

export function closedWindow(name: WindowName): void {
  if (opened.delete(name)) {
    watching.onChange?.();
  }
}

export function closeWindow(name: WindowName): void {
  routes.get(name)?.close();
}

export function openedWindow(name: WindowName, value = ''): void {
  if (opened.get(name) === value) {
    return;
  }
  opened.set(name, value);
  watching.onChange?.();
}

export function openWindows(): OpenWindows {
  return opened;
}

export function registerWindow(name: WindowName, route: WindowRoute): void {
  routes.set(name, route);
}

export function showWindow(name: WindowName, value: string): void {
  routes.get(name)?.open(value);
}

export function showWindows(wanted: OpenWindows): void {
  for (const name of [...opened.keys()].toReversed()) {
    if (wanted.has(name)) {
      continue;
    }
    routes.get(name)?.close();
  }
  for (const [name, value] of wanted) {
    if (opened.get(name) === value) {
      continue;
    }
    routes.get(name)?.open(value);
  }
}

export function watchWindows(onChange: () => void): void {
  opened.clear();
  watching.onChange = onChange;
}

export type OpenWindows = ReadonlyMap<WindowName, string>;

type Watching = { onChange: (() => void) | null };

type WindowRoute = { close: () => void; open: (value: string) => void };
