import { countedText } from '@rafaelss95/toolkit/counted-text';
import { CopyKind } from '#source/infrastructure/backups/copy-names';

export const backupsTexts = {
  cancel: 'Cancelar',
  copied: 'Cópia feita.',
  copyNow: 'Fazer uma cópia agora',
  copying: 'Fazendo a cópia…',
  empty: 'Nenhuma cópia ainda',
  emptyHint: 'A primeira sai sozinha na próxima madrugada, ou agora, no botão acima.',
  kinds: {
    [CopyKind.BEFORE_RESTORE]: 'Feita antes de restaurar',
    [CopyKind.DAILY]: 'Automática',
    [CopyKind.MANUAL]: 'Feita por você',
  } satisfies Record<CopyKind, string>,
  reload: 'Atualizar o site',
  restore: 'Restaurar',
  restoring: 'Restaurando…',
};

export function backupsNoteText(monthCount: number): string {
  return `Uma cópia por dia, guardada por cerca de ${String(monthCount)} meses: as mudanças na árvore, as fotos, as sugestões e os acessos.`;
}

export function restoreLabel(moment: string): string {
  return `Restaurar a cópia de ${moment}`;
}

export function restoreQuestion(moment: string): string {
  return `O site volta a ser como era em ${moment}. O que mudou depois sai, e quem perdeu o acesso depois dessa data volta a entrar. Antes, o site guarda uma cópia de agora, para você poder voltar atrás.`;
}

export function restoredText(moment: string, remainingCount: number): string {
  return remainingCount === 0
    ? `O site voltou a ser como era em ${moment}. Todos veem em cerca de um minuto.`
    : `${countedText(remainingCount, 'item ainda não voltou', 'itens ainda não voltaram')}. Espere um minuto e restaure a cópia de ${moment} de novo. Se não avançar, tente amanhã: o Cloudflare limita as gravações de cada dia.`;
}
