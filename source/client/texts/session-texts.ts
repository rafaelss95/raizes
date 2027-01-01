import { countedText } from '@rafaelss95/toolkit/counted-text';

export function sessionEndedText(hourCount: number): string {
  const hours = countedText(hourCount, 'hora', 'horas');
  return `O acesso de visitante dura ${hours}. Entre de novo com a sua conta do Google para continuar.`;
}
