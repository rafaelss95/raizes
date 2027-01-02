import type { WrittenForm } from '#source/client/forms/written-form';
import type { FactField, FactValue, PersonFacts } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { FormProblem } from '#source/client/tree-changes/form-answer';
import { Proof } from '#source/client/family/family-types';
import { textIn } from '#source/client/forms/written-form';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { defaultSource } from '#source/client/tree-changes/edit-context';
import { readWrittenFact } from '#source/client/tree-changes/edit-fields';
import { exampleDates } from '#source/client/tree-changes/written-date';
import { factFrom, isSameWritten, readFact } from '#source/client/tree-changes/written-facts';

export function readNamedFacts(form: WrittenForm, question: FactsQuestion): NamedFacts {
  const { name, problem: nameProblem } = readName(form);
  const { facts, problem: factProblem } = readFacts(form, question);
  return { facts, name, problem: nameProblem ?? factProblem };
}

function readFacts(
  form: WrittenForm,
  { beforeOf, fields, suggestion, today }: FactsQuestion,
): ReadFacts {
  const facts: Partial<Record<FactField, FactValue>> = {};
  for (const field of fields) {
    const before = beforeOf(field);
    const written = readWrittenFact(form, field);
    if (isSameWritten(written, readFact(before))) {
      continue;
    }
    const context = { before, defaultSource: defaultSource(suggestion), today };
    const fact = factFrom(field, written, context);
    if (fact == null) {
      const problem = treeChangesTexts.dateProblem(exampleDates);
      return { facts, problem: { change: null, field: `edit-${field}-date`, problem } };
    }
    if (fact.proof === Proof.PROBABLE && written.details.length === 0) {
      const problem = treeChangesTexts.likelyDetailsMissing;
      return { facts, problem: { change: null, field: `edit-${field}-details`, problem } };
    }
    facts[field] = fact;
  }
  return { facts, problem: null };
}

function readName(form: WrittenForm): ReadName {
  const name = textIn(form, 'edit-name');
  const problem = { change: null, field: 'edit-name', problem: treeChangesTexts.nameMissing };
  return { name, problem: name.length === 0 ? problem : null };
}

type FactsQuestion = FactsSource & Pick<EditContext, 'suggestion'>;

type FactsSource = {
  beforeOf: (field: FactField) => FactValue;
  fields: ReadonlyArray<FactField>;
  today: Date;
};

type NamedFacts = ReadFacts & ReadName;

type ReadFacts = { facts: PersonFacts; problem: FormProblem | null };

type ReadName = { name: string; problem: FormProblem | null };
