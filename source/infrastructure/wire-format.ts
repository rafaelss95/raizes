export enum FailureOrigin {
  PAGE = 'page',
  SERVER = 'server',
}

export const ACCESS_PROFILES_PATH = '/api/access-profiles';

export enum KeyPrefix {
  ACCESS = 'acesso:',
  ACCESS_LOG = 'access-log:',
  ACCESS_PERSON = 'acesso-pessoa:',
  ACCESS_VISIT = 'access-visit:',
  ATTACHMENT = 'anexo:',
  CALENDAR_LINK = 'calendar-link:',
  DOCUMENT_PICTURE = 'document-picture:',
  EMAIL_NEWS_CHOICE = 'email-news-choice:',
  EMAIL_NEWS_TOLD = 'email-news-told:',
  GUEST_FAMILY = 'guest-family:',
  KEY_CHANGE = 'key-change:',
  KEY_SUMMARY = 'key-summary:',
  NOTIFICATION_MARK = 'notification-mark:',
  PERSON_PHOTO = 'person-photo:',
  RATE = 'rl:',
  RECOLLECTION_REPLY = 'recollection-reply:',
  RESEARCH_FIND = 'research-find:',
  SETTLED_TREE_ALERT = 'tree-alert-settled:',
  SITE_FAILURE = 'site-failure:',
  SITE_FAILURE_LIMIT = 'site-failure-limit:',
  SUGGESTION = 'sugestao:',
  SUGGESTION_EVENT = 'suggestion-event:',
  TOUR = 'tour-seen:',
  TREE_CHANGE = 'tree-change:',
}

export enum NotificationKind {
  ADDED = 'added',
  APPROVED = 'approved',
  BACKUP = 'backup',
  FAILURE = 'failure',
  QUESTION = 'question',
  REFUSED = 'refused',
  REPLY = 'reply',
  SUGGESTION = 'suggestion',
}

export enum RateName {
  ATTACHMENT = 'anexo',
  DOCUMENT_PICTURE = 'document-picture',
  EMAIL_NEWS = 'email-news',
  PERSON_PHOTO = 'person-photo',
  REPLY = 'reply',
  SUGGESTION = 'sugestao',
}

export enum RecollectionReply {
  ANSWERED = 'answered',
  LATER = 'later',
  UNKNOWN = 'unknown',
}

export enum RequestState {
  ASKED = 'asked',
  REOPENED = 'reopened',
}

export enum SuggestionAction {
  ADJUST = 'ajuste',
  APPROVE = 'aprovar',
  DISCARD = 'descartar',
}

export enum SuggestionEventKind {
  ADDED = 'added',
  APPROVED = 'approved',
  QUESTION = 'question',
  REFUSED = 'refused',
  REOPENED = 'reopened',
  REPLY = 'reply',
}

export enum SuggestionKind {
  DOCUMENT = 'documento',
  GENERAL = 'geral',
  HYPOTHESIS = 'hipotese',
  PERSON = 'pessoa',
}

export enum SuggestionStatus {
  ADDED = 'incluida',
  APPROVED = 'aprovada',
  PENDING = 'pendente',
  REFUSED = 'recusada',
  REVIEWED = 'revisada',
  WAITING = 'aguardando',
}

export const ACCESS_PATH = '/api/access';
export const ATTACHMENTS_PATH = '/api/anexos';
export const BACKUPS_PATH = '/api/backups';
export const CALENDAR_LINK_PATH = '/api/calendar-link';
export const CALENDAR_PATH = '/calendar.ics';
export const CALENDAR_TOKEN_NAME = 'token';
export const DOCUMENT_PICTURES_PATH = '/api/document-pictures';
export const DOCUMENTS_PATH = '/api/documents';
export const GUEST_TEXTS_PATH = `${DOCUMENTS_PATH}/guest-texts`;
export const READING_TEXTS_PATH = `${DOCUMENTS_PATH}/texts`;
export const EMAIL_NEWS_PATH = '/api/email-news';
export const FILE_NAME_HEADER = 'x-nome';
export const NOTIFICATIONS_PATH = '/api/notifications';
export const OWN_SUGGESTIONS_PATH = '/api/own-suggestions';
export const PERSON_PHOTOS_PATH = '/api/person-photos';
export const PHOTO_SIDE_IN_PIXELS = 640;
export const RECOLLECTIONS_PATH = '/api/recollections';
export const RECORD_PATH_PATTERN =
  /^(\/api\/(?:anexos|own-suggestions|research|sugestoes|tree-alerts|tree-changes))\/([A-Za-z0-9_-]{1,40})$/u;
export const RESEARCH_JOURNAL_PATH = '/api/research-journal';
export const RESEARCH_PATH = '/api/research';
export const RESEARCH_REQUESTS_PATH = '/api/research-requests';
export const SITE_FAILURES_PATH = '/api/site-failures';
export const START_ANSWERS_ELEMENT = 'start-answers';
export const START_SCREEN = 'start';
export const SUGGESTIONS_PATH = '/api/sugestoes';
export const TOUR_PATH = '/api/tour';
export const TREE_ALERTS_PATH = '/api/tree-alerts';
export const TREE_CHANGES_PATH = '/api/tree-changes';
export const TREE_HISTORY_PATH = '/api/tree-history';
export const UPDATES_PATH = '/api/updates';
export const WEEK_SUMMARY_PATH = '/api/week-summary';
export const WEEK_SUMMARY_SEARCH = '?week-summary';
export const UNKNOWN_ORIGIN = 'desconhecido';
const notificationKinds = new Map<string, NotificationKind>(
  Object.values(NotificationKind).map((kind) => [kind, kind]),
);
const recollectionReplies = new Map<string, RecollectionReply>(
  Object.values(RecollectionReply).map((reply) => [reply, reply]),
);
const requestStates = new Map<string, RequestState>(
  Object.values(RequestState).map((state) => [state, state]),
);
const suggestionActions = new Map<string, SuggestionAction>(
  Object.values(SuggestionAction).map((action) => [action, action]),
);
const suggestionEventKinds = new Map<string, SuggestionEventKind>(
  Object.values(SuggestionEventKind).map((kind) => [kind, kind]),
);
const suggestionKinds = new Map<string, SuggestionKind>(
  Object.values(SuggestionKind).map((kind) => [kind, kind]),
);
const suggestionStatuses = new Map<string, SuggestionStatus>(
  Object.values(SuggestionStatus).map((status) => [status, status]),
);
export const wireFields = {
  action: 'acao',
  actionText: 'acaoTexto',
  author: 'autor',
  createdAt: 'criadoEm',
  deleted: 'apagada',
  documentId: 'documentoId',
  documentPart: 'documentoTexto',
  events: 'andamento',
  failure: 'error',
  files: 'arquivos',
  hypothesisId: 'hipoteseId',
  hypothesisTitle: 'hipoteseTitulo',
  id: 'id',
  isOwn: 'propria',
  isSuccessful: 'ok',
  key: 'chave',
  kind: 'tipo',
  message: 'mensagem',
  name: 'nome',
  personId: 'pessoaId',
  personName: 'pessoaNome',
  recollectionId: 'lembrancaId',
  senderEmail: 'remetente',
  size: 'tamanho',
  status: 'status',
  suggestion: 'sugestao',
  suggestions: 'sugestoes',
  total: 'total',
} as const;

export function notificationKindOrNull(text: string): NotificationKind | null {
  return notificationKinds.get(text) ?? null;
}

export function recollectionReplyOrNull(text: string): RecollectionReply | null {
  return recollectionReplies.get(text) ?? null;
}

export function requestStateOrNull(text: string): RequestState | null {
  return requestStates.get(text) ?? null;
}

export function suggestionActionOrNull(text: string): SuggestionAction | null {
  return suggestionActions.get(text) ?? null;
}

export function suggestionEventKindOrNull(text: string): SuggestionEventKind | null {
  return suggestionEventKinds.get(text) ?? null;
}

export function suggestionKindOrNull(text: string): SuggestionKind | null {
  return suggestionKinds.get(text) ?? null;
}

export function suggestionStatusOrNull(text: string): SuggestionStatus | null {
  return suggestionStatuses.get(text) ?? null;
}
