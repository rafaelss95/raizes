import { countedText } from '@rafaelss95/toolkit/counted-text';
import type {
  ConfigurableProfile,
  Permissions,
  SwitchName,
} from '#source/infrastructure/profile-permissions';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { ReservedReach } from '#source/infrastructure/profile-permissions';

export const profileTexts = {
  everyone:
    'Ao salvar, vale para todas as pessoas com este perfil, em cerca de um minuto. "Ver como" mostra o site com estas escolhas, sem salvar.',
  guestNote:
    'Vê a árvore e as histórias de quem já faleceu. Dados e documentos de quem está vivo ficam sempre fechados.',
  note: 'Cada pessoa tem um perfil. Toque em um para escolher o que ele pode fazer.',
  ownerNote: 'É você. Pode tudo, e só você muda perfis e acessos.',
  preview: 'Ver como',
  reserved: 'Documentos reservados que abre',
  returnToProfile: 'Voltar',
  save: 'Salvar',
  saved: 'Perfil atualizado. Vale em cerca de um minuto.',
  title: 'Perfis de acesso',
  unsaved: 'Mudanças não salvas',
};
export const reservedReachTexts = {
  [ReservedReach.ALL]: 'Todos',
  [ReservedReach.BRANCH]: 'Os do próprio ramo',
  [ReservedReach.CITED]: 'Só os que citam a pessoa',
} satisfies Record<ReservedReach, string>;
const scopeTexts = {
  [AccessProfile.ADMINISTRATOR]: {
    always: 'Adiciona visitantes.',
    inside: 'Nos ramos que administra',
    of: 'dos mesmos ramos',
  },
  [AccessProfile.FAMILY]: { always: null, inside: 'No próprio ramo', of: 'do próprio ramo' },
} satisfies Record<ConfigurableProfile, ScopeText>;
export const switchTexts = {
  canEdit: {
    hint: 'No próprio ramo. Desfaz só o que a própria pessoa mudou.',
    label: 'Editar fichas',
  },
  canReview: { hint: 'Do próprio ramo. A aprovação já edita a ficha.', label: 'Aprovar sugestões' },
  canSeeHistory: { hint: 'Só as mudanças do próprio ramo.', label: 'Ver o histórico' },
  canSend: { hint: 'Correções e novidades, para quem aprova.', label: 'Enviar sugestões' },
} satisfies Record<SwitchName, SwitchText>;

export function peopleCountText(count: number): string {
  return count === 0
    ? 'Ninguém tem este perfil'
    : countedText(count, 'pessoa tem este perfil', 'pessoas têm este perfil');
}

export function previewText(profile: string, name: string | null): string {
  return name == null ? `Vendo como ${profile}` : `Vendo como ${profile}: ${name}`;
}

export function profileSummary(
  profile: ConfigurableProfile,
  { canEdit, canReview, canSeeHistory, canSend, reservedReach }: Permissions,
): string {
  const { always, inside, of } = scopeTexts[profile];
  const managed = [
    canEdit ? 'edita fichas' : [],
    canReview ? 'aprova sugestões' : [],
    canSeeHistory ? 'vê o histórico' : [],
  ].flat();
  const listed = new Intl.ListFormat('pt-BR').format(managed);
  return [
    canSend ? 'Envia sugestões.' : [],
    always ?? [],
    managed.length === 0 ? [] : `${inside}, ${listed}.`,
    reservedSummary(reservedReach, of),
  ]
    .flat()
    .join(' ');
}

function reservedSummary(reach: ReservedReach, scope: string): string {
  switch (reach) {
    case ReservedReach.ALL:
      return 'Abre todos os documentos reservados.';
    case ReservedReach.BRANCH:
      return `Abre os documentos reservados ${scope}.`;
    case ReservedReach.CITED:
      return 'Dos documentos reservados, abre só os que citam a pessoa.';
  }
}

type ScopeText = { always: string | null; inside: string; of: string };

type SwitchText = { hint: string; label: string };
