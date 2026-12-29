import { copy } from '#source/copy';

export enum KeyPrefix {
  ACCESS = 'acesso:',
  ACCESS_PERSON = 'acesso-pessoa:',
  ATTACHMENT = 'anexo:',
  RATE = 'rl:',
  SUGGESTION = 'sugestao:',
}

export enum RateName {
  ATTACHMENT = 'anexo',
  SUGGESTION = 'sugestao',
}

export enum SuggestionAction {
  ADJUST = 'ajuste',
  APPROVE = 'aprovar',
  DISCARD = 'descartar',
}

export enum SuggestionKind {
  GENERAL = 'geral',
  HYPOTHESIS = 'hipotese',
  PERSON = 'pessoa',
}

export enum SuggestionStatus {
  PENDING = 'pendente',
  REVIEWED = 'revisada',
}

export const ATTACHMENTS_PATH = '/api/anexos';
export const FILE_NAME_HEADER = 'x-nome';
export const RECORD_PATH_PATTERN = /^(\/api\/(?:anexos|sugestoes))\/([A-Za-z0-9_-]{1,40})$/u;
export const SUGGESTIONS_PATH = '/api/sugestoes';
export const UNKNOWN_ORIGIN = 'desconhecido';
export const actionTexts = {
  [SuggestionAction.ADJUST]: copy.text.actionAdjust,
  [SuggestionAction.APPROVE]: copy.text.actionApprove,
  [SuggestionAction.DISCARD]: copy.text.actionDiscard,
} satisfies Record<SuggestionAction, string>;
const suggestionActions = new Map<string, SuggestionAction>(
  Object.values(SuggestionAction).map((action) => [action, action]),
);
const suggestionKinds = new Map<string, SuggestionKind>(
  Object.values(SuggestionKind).map((kind) => [kind, kind]),
);
export const wireFields = {
  action: 'acao',
  actionText: 'acaoTexto',
  author: 'autor',
  createdAt: 'criadoEm',
  deleted: 'apagada',
  failure: 'error',
  files: 'arquivos',
  hypothesisId: 'hipoteseId',
  hypothesisTitle: 'hipoteseTitulo',
  id: 'id',
  isSuccessful: 'ok',
  key: 'chave',
  kind: 'tipo',
  message: 'mensagem',
  name: 'nome',
  personId: 'pessoaId',
  personName: 'pessoaNome',
  reviewedAt: 'revisadaEm',
  size: 'tamanho',
  status: 'status',
  suggestion: 'sugestao',
  suggestions: 'sugestoes',
  total: 'total',
} as const;

export function suggestionActionOrNull(text: string): SuggestionAction | null {
  return suggestionActions.get(text) ?? null;
}

export function suggestionKindOrNull(text: string): SuggestionKind | null {
  return suggestionKinds.get(text) ?? null;
}
