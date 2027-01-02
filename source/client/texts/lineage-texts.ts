import { countForm } from '@rafaelss95/toolkit/counted-text';

export const lineageTexts = {
  back: 'Voltar',
  begin: 'Começar',
  close: 'Fechar',
  confirmed: 'Cada ligação está confirmada em documento.',
  continue: 'Continuar',
  inTree: 'Ver na árvore',
  introduction: 'Vamos voltar no tempo, um nome por vez, até o mais antigo.',
  title: 'Sua história',
};

export function generationCountText(count: number, who: string, oldest: string): string {
  return `${String(count)} gerações, de ${who} até ${oldest}`;
}

export function inkDescription(name: string): string {
  return `O nome de ${name}, escrito à mão`;
}

export function lineageLabel(ownerName: string | null): string {
  return ownerName == null ? lineageTexts.title : `A história de ${ownerName}`;
}

export function openPaperText(title: string): string {
  return `Ver o papel: ${title}`;
}

export function parentText(isMother: boolean, childName: string): string {
  return `${isMother ? 'mãe' : 'pai'} de ${childName}`;
}

export function photoText(name: string): string {
  return `Foto de ${name}`;
}

export function stripDescription(name: string): string {
  return `Pedaço do papel com o nome de ${name}`;
}

export function writtenCountText(count: number): string {
  return `${String(count)} ${countForm(count, 'antepassado', 'antepassados')} com o nome escrito à mão em papéis antigos`;
}
