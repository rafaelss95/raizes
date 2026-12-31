import { TextPart } from '#source/client/family/document-text';

export const correctionTexts = {
  approve: 'Aprovar e trocar o texto',
  current: 'Texto de hoje',
  linesChanged:
    'Mantenha o mesmo número de linhas. Cada linha acompanha uma linha da imagem do documento.',
  linesHint:
    'Cada linha acompanha uma linha da imagem. Corrija as palavras sem juntar nem separar linhas.',
  note: 'Recado para quem enviou (opcional)',
  save: 'Salvar',
  send: 'Enviar sugestão',
  sent: 'Sugestão enviada.',
  suggested: 'Texto sugerido',
  textMissing: 'O texto não pode ficar vazio.',
  textUnchanged: 'Nada mudou ainda.',
  written: 'Escreva como deveria ser',
};
const partTitles = {
  [TextPart.SUMMARY]: 'Resumo',
  [TextPart.TRANSCRIPTION]: 'Transcrição',
} satisfies Record<TextPart, string>;
const titles = {
  [TextPart.SUMMARY]: 'Corrigir o resumo',
  [TextPart.TRANSCRIPTION]: 'Corrigir a transcrição',
} satisfies Record<TextPart, string>;

export function correctionSubject(part: TextPart, title: string): string {
  return `${partTitles[part]}: ${title}`;
}

export function correctionTitle(part: TextPart): string {
  return titles[part];
}

export function suggestedByText(name: string): string {
  return `Sugestão de ${name}`;
}
