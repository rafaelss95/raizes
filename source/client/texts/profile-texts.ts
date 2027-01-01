import { countedText } from '@rafaelss95/toolkit/counted-text';
import type { Permissions, SwitchName } from '#source/infrastructure/profile-permissions';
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
const reservedSummaries = {
  [ReservedReach.ALL]: 'Abre todos os documentos reservados.',
  [ReservedReach.BRANCH]: 'Abre os documentos reservados do próprio ramo.',
  [ReservedReach.CITED]: 'Dos documentos reservados, abre só os que citam a pessoa.',
} satisfies Record<ReservedReach, string>;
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

export function profileSummary({
  canEdit,
  canReview,
  canSeeHistory,
  canSend,
  reservedReach,
}: Permissions): string {
  const managed = [
    canEdit ? 'edita fichas' : [],
    canReview ? 'aprova sugestões' : [],
    canSeeHistory ? 'vê o histórico' : [],
  ].flat();
  const listed = new Intl.ListFormat('pt-BR').format(managed);
  return [
    canSend ? 'Envia sugestões.' : [],
    managed.length === 0 ? [] : `No próprio ramo, ${listed}.`,
    reservedSummaries[reservedReach],
  ]
    .flat()
    .join(' ');
}

type SwitchText = { hint: string; label: string };
