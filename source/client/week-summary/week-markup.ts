import type { WeekRow } from '#source/client/week-summary/week-rows';
import { escapedHtml } from '#source/client/page/dom';
import { shortMomentText } from '#source/client/texts/moment-texts';
import { otherRowsText, weekSummaryTexts } from '#source/client/texts/week-summary-texts';
import { emptyListHtml, EmptyDrawing } from '#source/client/windows/empty-list';

const FIRST_ROW_COUNT = 5;

export function weekHtml(period: string, sections: ReadonlyArray<WeekSection>, now: Date): string {
  const isEmpty = sections.every(({ rows }) => rows.length === 0);
  const content = isEmpty
    ? emptyListHtml({
        drawing: EmptyDrawing.CALENDAR,
        hint: weekSummaryTexts.emptyHint,
        title: weekSummaryTexts.empty,
      })
    : sections.map((section) => sectionHtml(section, now)).join('');
  return `<p class="week-period">${escapedHtml(period)}</p>${content}`;
}

function rowHtml({ createdAt, detail, target, title }: WeekRow, now: Date): string {
  const time = shortMomentText(createdAt, now) ?? '';
  const notes = [detail, time].filter((note) => note.length > 0);
  const texts = `<b class="week-row-title">${escapedHtml(title)}</b>${notes.map((note) => `<small class="week-row-detail">${escapedHtml(note)}</small>`).join('')}`;
  return target == null
    ? `<li class="week-item week-row">${texts}</li>`
    : `<li class="week-item"><button class="week-row" data-target="${escapedHtml(target.name)}" data-target-value="${escapedHtml(target.value)}" type="button">${texts}</button></li>`;
}

function rowsHtml(rows: ReadonlyArray<WeekRow>, now: Date): string {
  return `<ul class="week-rows">${rows.map((row) => rowHtml(row, now)).join('')}</ul>`;
}

function sectionHtml({ absence, rows, title }: WeekSection, now: Date): string {
  const others = rows.slice(FIRST_ROW_COUNT);
  const count = rows.length === 0 ? '' : ` <span class="week-count">${String(rows.length)}</span>`;
  const content =
    rows.length === 0
      ? `<p class="week-absence">${absence}</p>`
      : rowsHtml(rows.slice(0, FIRST_ROW_COUNT), now);
  const more =
    others.length === 0
      ? ''
      : `<details class="week-others"><summary class="week-others-toggle">${otherRowsText(others.length)}</summary>${rowsHtml(others, now)}</details>`;
  return `<section class="week-section"><h3 class="week-title">${title}${count}</h3>${content}${more}</section>`;
}

export type WeekSection = { absence: string; rows: ReadonlyArray<WeekRow>; title: string };
