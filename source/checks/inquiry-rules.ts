import type { Family } from '#source/client/family/family-types';
import { InquiryStepKind } from '#source/client/family/family-types';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const stepKinds = new Set<string>(Object.values(InquiryStepKind));

export function inquiryProblems({
  hypotheses,
  inquiries = [],
  people,
}: Family): ReadonlyArray<string> {
  const known = new Set([hypotheses, people].flat().map(({ id }) => id));
  const inquiryIds = inquiries.map(({ id }) => id);
  const problems = inquiries.flatMap(({ id, personIds, steps }) => {
    const dates = steps.map(({ date }) => date);
    const isOrdered = dates.join(' ') === dates.toSorted().join(' ');
    return [
      personIds.every((personId) => known.has(personId))
        ? []
        : `Inquiry ${id} is about somebody who is not in the tree`,
      steps.every(({ kind }) => stepKinds.has(kind)) ? [] : `Inquiry ${id} has an unknown step`,
      isOrdered && dates.every((date) => DATE_PATTERN.test(date))
        ? []
        : `Inquiry ${id} has a wrong date, or steps out of order`,
    ].flat();
  });
  return [
    new Set(inquiryIds).size === inquiryIds.length ? [] : 'Two inquiries have the same id',
    problems,
  ].flat();
}
