import { countedText } from '@rafaelss95/toolkit/counted-text';
import { AccessProfile } from '#source/infrastructure/access-profile';

const HOURS_IN_DAY = 24;
const MINUTES_IN_HOUR = 60;
const MINUTE_IN_MILLISECONDS = 60_000;
export const accessProfileTexts = {
  [AccessProfile.ADMINISTRATOR]: 'Administrador',
  [AccessProfile.FAMILY]: 'Família',
  [AccessProfile.GUEST]: 'Visitante',
  [AccessProfile.OWNER]: 'Administrador principal',
} satisfies Record<AccessProfile, string>;
export const accessTexts = {
  accepted: 'Aceito',
  addedAt: 'Adicionado em',
  addedBy: 'por',
  allow: 'Adicionar e-mail',
  allowed: 'E-mail adicionado. A pessoa já pode entrar.',
  back: 'Voltar para a lista',
  block: 'Remover acesso',
  branches: 'Ramos que administra',
  branchesNote:
    'No começo, são os ramos da própria pessoa. Se desligar todos, eles voltam a valer.',
  calendar: 'Calendário',
  calendarNote: 'Esta pessoa tem um link secreto que leva as datas da família ao calendário dela.',
  cancel: 'Cancelar',
  cancelCalendar: 'Cancelar link do calendário',
  choosePerson: 'Escolher pessoa',
  close: 'Fechar',
  closedSession: 'Nenhuma aberta',
  confirm: 'Confirmar',
  email: 'E-mail',
  emailPlaceholder: 'pessoa@exemplo.com',
  emptyList: 'Nenhum e-mail na lista.',
  failure: 'Não foi possível concluir agora. Tente novamente em instantes.',
  familyNote: 'Use o e-mail da conta do Google. A família vê e envia tudo.',
  invite: 'Convite',
  inviteEnded: 'Convite vencido',
  list: 'E-mails autorizados',
  loading: 'Carregando a lista…',
  nobody: 'Nenhuma pessoa',
  online: 'Online agora',
  openTerm: 'Sem prazo',
  pendingInvite: 'Convite ainda não aceito',
  person: 'Quem é na árvore',
  personNote: 'O site abre na visão desta pessoa e mostra o parentesco de todos com ela.',
  profile: 'Perfil de acesso',
  refresh: 'Atualizar',
  refreshed: 'Lista atualizada.',
  refreshing: 'Atualizando…',
  retry: 'Tentar novamente',
  saving: 'Salvando…',
  session: 'Sessão',
  term: 'Prazo do convite',
  title: 'Acesso ao sistema',
  visit: 'Último acesso',
  waiting: 'Ainda não aceito',
};
export const adminBadgeTexts = {
  administrators: 'Só administradores veem',
  soleAdministrator: 'Só você vê',
};

export function accessChangedText(name: string, profile: AccessProfile): string {
  return `${name} agora entra como ${accessProfileTexts[profile].toLowerCase()}. Vale em cerca de um minuto.`;
}

export function branchesChangedText(name: string, branches: string | null): string {
  return branches == null
    ? `${name} administra os ramos da própria pessoa. Vale em cerca de um minuto.`
    : `${name} agora administra: ${branches}. Vale em cerca de um minuto.`;
}

export function blockEmailText(email: string): string {
  return `Tem certeza que deseja remover o acesso de ${email}? A pessoa deixa de entrar no Raízes em cerca de um minuto. As sugestões que ela já enviou continuam guardadas.`;
}

export function blockedEmailText(email: string): string {
  return `O acesso de ${email} foi removido.`;
}

export function cancelCalendarText(name: string): string {
  return `Tem certeza que deseja cancelar o link do calendário de ${name}? As datas param de atualizar e somem quando o calendário buscar de novo. Quem tem acesso ao site pode criar outro link em "Datas".`;
}

export function canceledCalendarText(name: string): string {
  return `O link do calendário de ${name} foi cancelado. Vale em cerca de um minuto.`;
}

export function endsInText(milliseconds: number): string {
  return `Acaba em ${durationText(Math.ceil(milliseconds / MINUTE_IN_MILLISECONDS))}`;
}

export function guestNoteText(hourCount: number): string {
  const hours = countedText(hourCount, 'hora', 'horas');
  return `Use o e-mail da conta do Google. O visitante vê a árvore e as histórias de quem já faleceu. De quem está vivo, vê só o nome. Cada visita dura até ${hours}.`;
}

export function inviteEndsInText(milliseconds: number): string {
  return `Convite acaba em ${durationText(Math.ceil(milliseconds / MINUTE_IN_MILLISECONDS))}`;
}

export function linkedPersonText(email: string, isLinked: boolean): string {
  return isLinked
    ? `O site já sabe quem usa ${email}. Vale na próxima vez que a pessoa abrir o Raízes, em cerca de um minuto.`
    : `${email} ficou sem pessoa escolhida.`;
}

export function onlineCountText(count: number): string {
  return countedText(count, 'pessoa online agora', 'pessoas online agora');
}

export function onlineNoteText(minuteCount: number): string {
  return `Online é quem usou o site nos últimos ${String(minuteCount)} minutos.`;
}

export function renewedTermText(dayCount: number, isOne: boolean): string {
  return `${termText(dayCount, isOne)} a partir de hoje`;
}

export function savedTermText(day: string, hasEnded: boolean): string {
  return hasEnded ? `Terminou em ${day}` : `Até ${day}`;
}

export function seenText(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / MINUTE_IN_MILLISECONDS);
  return minutes < 1 ? 'Agora mesmo' : `Há ${durationText(minutes)}`;
}

export function sessionEndsInText(milliseconds: number): string {
  return `Sessão acaba em ${durationText(Math.ceil(milliseconds / MINUTE_IN_MILLISECONDS))}`;
}

export function termText(dayCount: number, isOne: boolean): string {
  return `${String(dayCount)} ${isOne ? 'dia' : 'dias'}`;
}

function durationText(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_IN_HOUR);
  const days = Math.floor(hours / HOURS_IN_DAY);
  if (days > 0) {
    const rest = hours % HOURS_IN_DAY;
    return `${termText(days, days === 1)}${rest === 0 ? '' : ` e ${String(rest)} h`}`;
  }
  const rest = minutes % MINUTES_IN_HOUR;
  const parts = [hours === 0 ? '' : `${String(hours)} h`, rest === 0 ? '' : `${String(rest)} min`];
  return parts.filter((part) => part.length > 0).join(' ');
}
