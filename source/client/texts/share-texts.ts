export const shareCopy = {
  drawingFailure: 'Não deu para criar a imagem agora. Tente novamente.',
  me: 'mim',
  shareFailure: 'Não deu para abrir o compartilhamento aqui. Toque e segure a imagem.',
};

export function ancestorCountText(ancestorCount: number): string | null {
  return ancestorCount === 0 ? null : String(ancestorCount);
}

export function ancestorsSentence(ancestorCount: number, who: string): string {
  if (ancestorCount === 0) {
    return `Ainda falta descobrir quem veio antes de ${who}`;
  }
  return ancestorCount === 1 ? `pessoa veio antes de ${who}` : `pessoas vieram antes de ${who}`;
}

export function shareFileName(name: string): string {
  return `raizes-${name}.png`;
}

export function shareImageAlt(sentence: string): string {
  return `Árvore com a frase: ${sentence}`;
}
