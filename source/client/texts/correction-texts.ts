import { TextPart } from '#source/client/family/document-text';

export const correctionTexts = {
  approve: 'Aprovar e trocar o texto',
  current: 'Texto atual',
  note: 'Recado para quem enviou (opcional)',
  save: 'Salvar',
  send: 'Enviar sugestão',
  sent: 'Sugestão enviada.',
  suggested: 'Texto sugerido',
  textMissing: 'O texto não pode ficar vazio.',
  textUnchanged: 'Nada mudou ainda.',
  written: 'Escreva como deveria ser',
};
const lineRules = {
  [TextPart.SUMMARY]: null,
  [TextPart.TODAY]: {
    changed:
      'Mantenha o mesmo número de linhas. Cada linha é uma frase ligada a um trecho do documento.',
    hint: 'Cada linha é uma frase do documento. Corrija as palavras sem juntar nem separar linhas.',
  },
  [TextPart.TRANSCRIPTION]: {
    changed:
      'Mantenha o mesmo número de linhas. Cada linha acompanha uma linha da imagem do documento.',
    hint: 'Cada linha acompanha uma linha da imagem. Corrija as palavras sem juntar nem separar linhas.',
  },
} satisfies Record<TextPart, LineRules | null>;
const partTitles = {
  [TextPart.SUMMARY]: 'Resumo',
  [TextPart.TODAY]: 'Português de hoje',
  [TextPart.TRANSCRIPTION]: 'Transcrição',
} satisfies Record<TextPart, string>;
const titles = {
  [TextPart.SUMMARY]: 'Corrigir o resumo',
  [TextPart.TODAY]: 'Corrigir o português de hoje',
  [TextPart.TRANSCRIPTION]: 'Corrigir a transcrição',
} satisfies Record<TextPart, string>;

export function correctionSubject(part: TextPart, title: string): string {
  return `${partTitles[part]}: ${title}`;
}

export function correctionTitle(part: TextPart): string {
  return titles[part];
}

export function lineRulesOf(part: TextPart): LineRules | null {
  return lineRules[part];
}

export function suggestedByText(name: string): string {
  return `Sugestão de ${name}`;
}

type LineRules = { changed: string; hint: string };
