import type { FactField, FactValue, PersonFacts } from '#source/client/tree-changes/change-types';
import type { EditContext } from '#source/client/tree-changes/edit-context';
import type { FormProblem } from '#source/client/tree-changes/form-answer';
import { Proof } from '#source/client/family/family-types';
import { treeChangesTexts } from '#source/client/texts/tree-changes-texts';
import { defaultSource } from '#source/client/tree-changes/edit-context';
import { readText, readWrittenFact } from '#source/client/tree-changes/edit-fields';
import { exampleDates } from '#source/client/tree-changes/written-date';
import { factFrom, isSameWritten, readFact } from '#source/client/tree-changes/written-facts';

export function readFacts({ beforeOf, fields, suggestion, today }: FactsQuestion): ReadFacts {
  const facts: Partial<Record<FactField, FactValue>> = {};
  for (const field of fields) {
    const before = beforeOf(field);
    const written = readWrittenFact(field);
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

export function readName(): ReadName {
  const name = readText('edit-name');
  const problem = { change: null, field: 'edit-name', problem: treeChangesTexts.nameMissing };
  return { name, problem: name.length === 0 ? problem : null };
}

type FactsQuestion = FactsSource & Pick<EditContext, 'suggestion'>;

type FactsSource = {
  beforeOf: (field: FactField) => FactValue;
  fields: ReadonlyArray<FactField>;
  today: Date;
};

type ReadFacts = { facts: PersonFacts; problem: FormProblem | null };

type ReadName = { name: string; problem: FormProblem | null };
