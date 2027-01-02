import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { ListedFailure } from '#source/client/site-failures/failures-client';
import { WindowName } from '#source/client/app/open-windows';
import { ViewId } from '#source/client/app/view-state';
import { absenceTexts } from '#source/client/texts/absence-texts';
import { adminMenuTexts, controlsCopy } from '#source/client/texts/controls-texts';
import { lineageTexts } from '#source/client/texts/lineage-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { pageShellTexts } from '#source/client/texts/page-shell-texts';
import { pageCopy } from '#source/client/texts/page-texts';
import { windowTitles } from '#source/client/texts/window-titles';
import { START_SCREEN } from '#source/infrastructure/wire-format';

const LINE_SEPARATOR = '\n';
const PART_SEPARATOR = ', ';
const SERVER_PATH_START = '/';
export const failuresTexts = {
  copied: 'Detalhes copiados. Cole na conversa com o agente.',
  copy: 'Copiar para o agente',
  copyFailed: 'Não deu para copiar. Abra os detalhes e copie o texto.',
  details: 'Detalhes para corrigir',
  empty: 'Nenhum erro por aqui',
  emptyHint: 'Se algo quebrar no dispositivo de alguém, aparece aqui e no sino.',
  note: 'Quem estava usando não fica guardado. Cada erro some um mês depois da última vez.',
  remove: 'Já corrigi',
  removed: 'Erro tirado da lista. Se voltar a acontecer, você recebe outro aviso.',
  someDevice: 'Dispositivo não identificado',
  title: pageCopy.failures,
};
const screenNames = new Map<string, string>([
  [START_SCREEN, 'Não abriu'],
  [ViewId.CANOPY, pageShellTexts.canopyView],
  [ViewId.FAMILY, pageShellTexts.familyView],
  [ViewId.FAN, pageShellTexts.fanView],
  [ViewId.GENERATIONS, pageShellTexts.generationsView],
  [ViewId.LINES, pageShellTexts.linesView],
  [ViewId.MAP, pageShellTexts.mapView],
  [ViewId.TREE_3D, 'Árvore em três dimensões'],
  [WindowName.ABOUT, pageCopy.about],
  [WindowName.ACCESS, pageCopy.access],
  [WindowName.ADMINISTRATION, adminMenuTexts.title],
  [WindowName.ALERTS, pageCopy.treeAlerts],
  [WindowName.APPEARANCE, pageCopy.appearance],
  [WindowName.ARCHIVE, pageCopy.archive],
  [WindowName.BACKUPS, pageCopy.backups],
  [WindowName.BOOK, pageCopy.book],
  [WindowName.CALENDAR, pageCopy.calendar],
  [WindowName.CORRECTION, pageCopy.correction],
  [WindowName.DATES, pageCopy.dates],
  [WindowName.DOCUMENT, 'Documento'],
  [WindowName.EDIT, 'Editar ficha'],
  [WindowName.EXPORT, pageCopy.exportTree],
  [WindowName.FAILURES, failuresTexts.title],
  [WindowName.FILTERS, controlsCopy.filters],
  [WindowName.GLOSSARY, pageCopy.glossary],
  [WindowName.GODPARENT, windowTitles.godparent],
  [WindowName.HISTORY, pageCopy.treeHistory],
  [WindowName.HYPOTHESIS, pageCopy.reviewHypothesis],
  [WindowName.JOURNEY, pageCopy.journey],
  [WindowName.KINSHIP, pageCopy.kinship],
  [WindowName.LEVEL_CHANGES, pageCopy.levelChanges],
  [WindowName.NOTIFICATIONS, pageShellTexts.notifications],
  [WindowName.ABSENCE, absenceTexts.title],
  [WindowName.DOTS, pageCopy.dots],
  [WindowName.LINEAGE, lineageTexts.title],
  [WindowName.LIVES, pageCopy.lives],
  [WindowName.OPENING, pageCopy.opening],
  [WindowName.ORIGINS, pageCopy.origins],
  [WindowName.PEOPLE, pageCopy.people],
  [WindowName.PHOTO, pageCopy.photo],
  [WindowName.PROGRESS, pageCopy.progress],
  [WindowName.QUESTIONS, pageCopy.questions],
  [WindowName.PROPOSAL, pageCopy.reviewDocument],
  [WindowName.RECOLLECTION, pageCopy.recollection],
  [WindowName.REPORT, 'Descendentes e folha de família'],
  [WindowName.SEARCH, pageCopy.searchPerson],
  [WindowName.STORIES, pageCopy.stories],
  [WindowName.SUGGESTION, pageShellTexts.suggest],
  [WindowName.SUGGESTIONS, pageCopy.suggestions],
  [WindowName.TIMELINE, pageCopy.timeline],
  [WindowName.UNLINK, pageCopy.unlink],
  [WindowName.VIEW_AS, pageCopy.viewAs],
]);

export function agentFailureText(failure: ListedFailure): string {
  return [
    'Corrija este erro do Raízes (repositório rafaelss95/raizes).',
    ...failureLines(failure),
    'As posições são do arquivo montado naquela versão. Monte a mesma versão para achar o trecho no código.',
  ].join(LINE_SEPARATOR);
}

export function failureLines(failure: ListedFailure): ReadonlyArray<string> {
  const { count, device, firstAt, message, name, places, screen, version } = failure;
  const error = [name, message].filter((part) => part.length > 0).join(': ');
  const lines = [
    ['Erro', error],
    ['Tela', screenText(screen)],
    ['Onde no código', places.join(PART_SEPARATOR)],
    ['Versão', version],
    ['Dispositivo', device],
    ['Primeira vez', fullMomentText(firstAt) ?? ''],
    ['Vezes', String(count)],
  ] as const;
  return lines.flatMap(([label, text]) => (text.length === 0 ? [] : [`${label}: ${text}`]));
}

export function failureSummary({ count, device, screen }: ListedFailure, moment: string): string {
  const times = countedText(count, 'vez', 'vezes');
  const isServer = screen.startsWith(SERVER_PATH_START);
  return [device || (isServer ? '' : failuresTexts.someDevice), times, moment]
    .filter((part) => part.length > 0)
    .join(PART_SEPARATOR);
}

export function removeLabel({ screen }: ListedFailure): string {
  return `${failuresTexts.remove}: ${screenText(screen)}`;
}

export function screenText(screen: string): string {
  return screen.startsWith(SERVER_PATH_START)
    ? `Servidor (${screen})`
    : (screenNames.get(screen) ?? pageCopy.siteName);
}
