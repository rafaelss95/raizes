import type { Descendant, DescendantFamily } from '#source/client/family/descendants';
import type { DescendantsReport } from '#source/client/scenes/family-reports/report-types';
import { DescentState, ROOT_NUMBER, SAMPLE_NUMBER } from '#source/client/family/descendants';
import { personOf } from '#source/client/family/family-store';
import { escapedHtml } from '#source/client/page/dom';
import { isInDirectLine, personLine } from '#source/client/scenes/family-reports/report-people';
import {
  childrenOfText,
  descendantsTexts,
  familySheetTexts,
  generationTitle,
} from '#source/client/texts/family-reports-texts';

export function descendantsHtml(report: DescendantsReport): string {
  const { generations, hasProbable, ids, summary } = report;
  const roots = ids.map((id) =>
    descendantHtml({ firstNumber: null, id, number: ROOT_NUMBER, state: DescentState.FIRM }),
  );
  const probable = hasProbable
    ? `<p class="report-legend report-warning">${descendantsTexts.probable}</p>`
    : '';
  const sections = generations.map(
    ({ families }, index) =>
      `<section class="report-section"><h3 class="report-heading">${generationTitle(index + 1)}</h3>${families.map((family) => familyHtml(family)).join('')}</section>`,
  );
  return `<p class="report-summary" data-part="summary">${summary}</p><p class="report-legend">${descendantsTexts.numbers(SAMPLE_NUMBER)}</p>${probable}<ol class="report-people">${roots.join('')}</ol>${sections.join('')}`;
}

function descendantHtml(descendant: Descendant): string {
  const { id, number, state } = descendant;
  const { details, kinship, name, warning, years } = personLine(descendant);
  const line = isInDirectLine(id) ? ' data-direct-line' : '';
  const notes = [
    details.map((text) => noteHtml('report-note', text)),
    warning == null ? [] : noteHtml('report-note report-warning', warning),
  ].flat();
  const pill =
    kinship.length === 0 ? '' : `<span class="report-pill">${escapedHtml(kinship)}</span>`;
  const isFirm = state === DescentState.FIRM;
  const dates = years == null ? '' : `<span class="report-years">${escapedHtml(years)}</span>`;
  return `<li class="report-person"${line}${isFirm ? '' : ` data-state="${state}"`}><button class="report-open" data-person="${id}" type="button"><span class="report-number">${number}</span><span class="report-name">${escapedHtml(name)}</span>${dates}</button>${notes.join('')}${pill}</li>`;
}

function familyHtml({ children, couple, number, otherId, parentId }: DescendantFamily): string {
  const names = [parentId, otherId ?? []].flat().map((id) => personOf(id).name);
  return `<div class="report-family"><div class="report-parents"><span>${escapedHtml(childrenOfText(number, names))}</span><button class="report-link" data-sheet="${couple.value}" type="button">${familySheetTexts.viewSheet}</button></div><ol class="report-people">${children.map((child) => descendantHtml(child)).join('')}</ol></div>`;
}

function noteHtml(className: string, text: string): string {
  return `<span class="${className}">${escapedHtml(text)}</span>`;
}
