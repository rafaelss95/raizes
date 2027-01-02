import type { PersonEdit, TreeChange } from '#source/client/tree-changes/change-types';
import { TextPart } from '#source/client/family/document-text';
import { ChangeKind, FactField } from '#source/client/tree-changes/change-types';

const WORD_SEPARATOR = ', ';
export const CHANGES_FAILURE_TEXT =
  'As mudanças mais recentes não carregaram. Atualize a página para ver tudo.';
const correctedTitles = {
  [TextPart.SUMMARY]: 'O resumo de um documento mudou',
  [TextPart.TODAY]: 'O português de hoje de um documento mudou',
  [TextPart.TRANSCRIPTION]: 'A transcrição de um documento mudou',
} satisfies Record<TextPart, string>;
export const factNames = {
  [FactField.BAPTISM]: 'Batismo',
  [FactField.BIRTH]: 'Nascimento',
  [FactField.DEATH]: 'Óbito',
  [FactField.MARRIAGE]: 'Casamento',
} satisfies Record<FactField, string>;

export function changeDetail(change: TreeChange): string | null {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return null;
    case ChangeKind.DOCUMENT:
      return change.document.title;
    case ChangeKind.EDIT: {
      const [edit = null] = change.people;
      return edit == null ? null : sentenceOf(changedParts(edit));
    }
    case ChangeKind.HYPOTHESIS:
      return change.title;
    case ChangeKind.LINK:
      return change.reason;
    case ChangeKind.TEXT:
      return change.title;
  }
}

export function changeTitle(change: TreeChange, name: string): string {
  switch (change.kind) {
    case ChangeKind.ADDITION:
      return `${name} entrou na árvore`;
    case ChangeKind.DOCUMENT:
      return 'Um documento entrou no Acervo';
    case ChangeKind.EDIT:
      return `A ficha de ${name} mudou`;
    case ChangeKind.HYPOTHESIS:
      return 'Uma hipótese saiu da lista';
    case ChangeKind.LINK:
      return `Um parentesco de ${name} foi descartado`;
    case ChangeKind.TEXT:
      return correctedTitles[change.part];
  }
}

function changedParts({ notes, values }: PersonEdit): ReadonlyArray<string> {
  const { facts, godparents, isDeceased, name } = values;
  return [
    name == null ? [] : ['nome'],
    Object.hasOwn(values, 'sex') ? ['sexo'] : [],
    Object.values(FactField).flatMap((field) =>
      facts[field] == null ? [] : [factNames[field].toLowerCase()],
    ),
    godparents == null ? [] : ['padrinhos'],
    isDeceased == null || facts.death != null ? [] : ['falecimento'],
    Object.hasOwn(values, 'parentageProof') ? ['filiação'] : [],
    Object.values(notes).flat().length === 0 ? [] : ['notas'],
  ].flat();
}

function sentenceOf(parts: ReadonlyArray<string>): string {
  const last = parts.at(-1) ?? '';
  const others = parts.slice(0, -1).join(WORD_SEPARATOR);
  const listed = others.length === 0 ? last : `${others} e ${last}`;
  return `${listed.charAt(0).toUpperCase()}${listed.slice(1)}`;
}
