import type {
  DescendantsReport,
  Report,
  ReportOption,
} from '#source/client/scenes/family-reports/report-types';
import { viewState } from '#source/client/app/view-state';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { childrenOfCouple, couplesOf } from '#source/client/family/couples';
import {
  descendantCount,
  descendantsOf,
  DescentState,
  SAMPLE_NUMBER,
} from '#source/client/family/descendants';
import { family, isKnownPerson, personOf } from '#source/client/family/family-store';
import { ancestorDepths, childIds, descendantDepths } from '#source/client/family/relatives';
import { ReportKind } from '#source/client/scenes/family-reports/report-kind';
import {
  descendantsCountText,
  descendantsTexts,
  descendantsTitle,
} from '#source/client/texts/family-reports-texts';

export function descendantsReport(ids: ReadonlyArray<string>): DescendantsReport {
  const generations = descendantsOf(ids);
  const count = descendantCount(generations);
  return {
    generations,
    hasProbable: generations.some(({ families }) =>
      families.some(({ children }) => children.some((child) => child.state !== DescentState.FIRM)),
    ),
    ids,
    summary: descendantsCountText(count, generations.length),
    title: descendantsTitle(ids.map((id) => personOf(id).name)),
  };
}

export function openedDescendants(value: string): Report {
  const [first = '', second = null] = value.split(VALUE_SEPARATOR);
  const personId = isKnownPerson(first) && childIds(first).length > 0 ? first : oldestAncestor();
  const unions = unionOptions(personId);
  const partnerId = unions.find((union) => union.value === second)?.value ?? null;
  const report = descendantsReport([personId, partnerId ?? []].flat());
  return {
    chosen: personId,
    chosenUnion: partnerId ?? '',
    content: { kind: ReportKind.DESCENDANTS, report },
    helpTexts: [
      descendantsTexts.numbers(SAMPLE_NUMBER),
      report.hasProbable ? descendantsTexts.probable : [],
    ].flat(),
    options: descendantsOptions(),
    title: report.title,
    unions,
    value: report.ids.join(VALUE_SEPARATOR),
    write: async (): Promise<Uint8Array> => {
      const { descendantsPdf } =
        await import('#source/client/scenes/family-reports/descendants-pages');
      return descendantsPdf(report);
    },
  };
}

function descendantsOptions(): ReadonlyArray<ReportOption> {
  return family().people.flatMap(({ id, name }) =>
    childIds(id).length === 0 ? [] : [{ text: name, value: id }],
  );
}

function oldestAncestor(): string {
  const { rootId } = viewState;
  const sizes = [...ancestorDepths(rootId).keys()].map((id) => ({
    id,
    size: descendantDepths(id).size,
  }));
  const [largest] = sizes.toSorted((one, other) => other.size - one.size);
  return largest?.id ?? rootId;
}

function unionOptions(personId: string): ReadonlyArray<ReportOption> {
  const partners = couplesOf(personId).flatMap((couple) => {
    const partnerId = couple.ids.find((id) => id !== personId);
    return partnerId == null || childrenOfCouple(couple).length === 0 ? [] : [partnerId];
  });
  return partners.length <= 1
    ? []
    : [
        { text: descendantsTexts.allUnions, value: '' },
        ...partners.map((id) => ({ text: personOf(id).name, value: id })),
      ];
}
