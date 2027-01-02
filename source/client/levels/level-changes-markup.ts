import type { ChangedPerson } from '#source/client/levels/level-days';
import type { ListSection } from '#source/client/windows/growing-list';
import { levelArrowHtml } from '#source/client/levels/level-arrow';
import { changedPerson, levelDays } from '#source/client/levels/level-days';
import { escapedHtml } from '#source/client/page/dom';
import { levelMoveTexts } from '#source/client/texts/level-move-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';
import { plainSection } from '#source/client/windows/growing-list';

export function levelChangeList(): ReadonlyArray<ListSection> {
  const days = levelDays();
  if (days.length === 0) {
    const { empty: title, emptyHint: hint } = levelMoveTexts;
    return [plainSection(emptyListHtml({ drawing: EmptyDrawing.LEAF, hint, title }))];
  }
  return days.map(({ day, people }) => ({
    closing: '</ul></section>',
    opening: `<section class="question-section"><h3 class="question-section-title">${day} <small class="question-count">${String(people.length)}</small></h3><ul class="suggestion-rows" data-rows>`,
    rows: people.flatMap((steps) => {
      const [first] = steps;
      return first == null ? [] : [(): string => rowHtml(changedPerson(first, steps))];
    }),
  }));
}

function detailHtml(name: string, text: string): string {
  return `<small class="${name}">${escapedHtml(text)}</small>`;
}

function rowHtml({ id, move, name, reasons, role, steps }: ChangedPerson): string {
  const details = [
    role.length === 0 ? [] : detailHtml('suggestion-detail', role),
    steps.map((step) => detailHtml('level-change-step', step)),
    reasons.map((reason) => detailHtml('level-change-reason', reason)),
  ].flat();
  return `<li class="suggestion-item"><button class="level-change suggestion-row" data-person="${id}" type="button">${levelArrowHtml(move)}<span><b class="suggestion-title">${escapedHtml(name)}</b>${details.join('')}</span></button></li>`;
}
