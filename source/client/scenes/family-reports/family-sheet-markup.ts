import type {
  SheetChild,
  SheetContents,
  SheetDocument,
  SheetPerson,
} from '#source/client/scenes/family-reports/sheet-contents';
import { escapedHtml } from '#source/client/page/dom';
import { lockIconHtml } from '#source/client/scenes/documents/lock-look';
import { sheetRows } from '#source/client/scenes/family-reports/sheet-contents';
import { familySheetTexts, weakParentsText } from '#source/client/texts/family-reports-texts';

export function familySheetHtml(contents: SheetContents): string {
  const { children, documents, people, union } = contents;
  const { childless, undocumented } = familySheetTexts;
  const wedding =
    union == null
      ? ''
      : `<dl class="sheet-facts sheet-union">${factHtml(union.label, union.text)}</dl>`;
  const childLines = children.map((child, index) => childHtml(child, index + 1));
  const papers = documents.map((document) => documentHtml(document));
  return [
    `<div class="sheet-couple">${people.map((person) => personHtml(person)).join('')}</div>`,
    wedding,
    sectionHtml(
      familySheetTexts.children,
      childLines.length === 0
        ? emptyHtml(childless)
        : `<ol class="report-people">${childLines.join('')}</ol>`,
    ),
    sectionHtml(
      familySheetTexts.documents,
      papers.length === 0
        ? emptyHtml(undocumented)
        : `<ul class="report-people">${papers.join('')}</ul>`,
    ),
  ].join('');
}

function childHtml(child: SheetChild, place: number): string {
  const { couple, id, name, unions, weakLevel, weakReason, years } = child;
  const link = couple == null ? '' : sheetLinkHtml(couple.value, familySheetTexts.viewSheet);
  const warning =
    weakLevel == null
      ? ''
      : `<span class="report-note report-warning">${escapedHtml(weakParentsText(weakLevel, weakReason))}</span>`;
  const notes = unions.map((text) => `<span class="report-note">${escapedHtml(text)}</span>`);
  const dates = years == null ? '' : `<span class="report-years">${escapedHtml(years)}</span>`;
  const state = weakLevel == null ? '' : ' data-state="probable"';
  return `<li class="report-person"${state}><button class="report-open" data-person="${id}" type="button"><span class="report-number">${String(place)}</span><span class="report-name">${escapedHtml(name)}</span>${dates}</button>${notes.join('')}${warning}${link}</li>`;
}

function documentHtml({ id, isLocked, sourceLines, title }: SheetDocument): string {
  if (isLocked) {
    return `<li class="report-person sheet-locked">${lockIconHtml('sheet-lock')}<span class="report-name">${escapedHtml(title)}</span></li>`;
  }
  const lines = sourceLines.map((line) => `<span class="report-note">${escapedHtml(line)}</span>`);
  return `<li class="report-person"><button class="report-open" data-document="${id}" type="button"><span class="report-name">${escapedHtml(title)}</span></button>${lines.join('')}</li>`;
}

function emptyHtml(text: string): string {
  return `<p class="report-legend">${text}</p>`;
}

function factHtml(label: string, text: string): string {
  return `<div class="sheet-fact"><dt class="sheet-label">${label}</dt><dd class="sheet-value">${escapedHtml(text)}</dd></div>`;
}

function personHtml({ facts, id, name, parents }: SheetPerson): string {
  const rows = sheetRows.flatMap(({ label, row }) =>
    facts[row].length === 0 ? [] : [factHtml(label, facts[row])],
  );
  const link = parents == null ? '' : sheetLinkHtml(parents.value, familySheetTexts.parentsSheet);
  return `<section class="sheet-person"><button class="report-open" data-person="${id}" type="button"><span class="sheet-name">${escapedHtml(name)}</span></button><dl class="sheet-facts">${rows.join('')}</dl>${link}</section>`;
}

function sectionHtml(title: string, html: string): string {
  return `<section class="report-section"><h3 class="report-heading">${title}</h3>${html}</section>`;
}

function sheetLinkHtml(value: string, text: string): string {
  return `<button class="report-link" data-sheet="${value}" type="button">${text}</button>`;
}
