import type { Fact } from '#source/client/scenes/timeline/timeline-facts';
import type { TimelineYear } from '#source/client/scenes/timeline/timeline-years';
import type { ListSection } from '#source/client/windows/growing-list';
import { monogramHtml } from '#source/client/family/monogram';
import { escapedHtml } from '#source/client/page/dom';
import { shownFact, timelineYearList } from '#source/client/scenes/timeline/timeline-years';
import { timelineCopy, withoutYearText, yearsLaterText } from '#source/client/texts/timeline-texts';
import { plainSection } from '#source/client/windows/growing-list';

const NOW_GAP_IN_PIXELS = 44;
export const NOW = 'now';

export function timelineList(): ReadonlyArray<ListSection> {
  const { undatedCount, years } = timelineYearList();
  return [
    years.map((year) => ({ closing: '', opening: '', rows: [(): string => yearHtml(year)] })),
    plainSection(nowHtml(undatedCount)),
  ].flat();
}

function detailHtml(details: ReadonlyArray<string>): string {
  return details
    .map((part, index) => {
      const separator = index < details.length - 1 ? ' ·' : '';
      return `<span class="fact-detail-part">${escapedHtml(part)}${separator}</span>`;
    })
    .join(' ');
}

function factHtml(fact: Fact, before: Fact | null): string {
  const shown = shownFact(fact, before);
  const { details, documentId, isOfViewer, isSameDay, kind, names, people, personId, side, verb } =
    shown;
  const viewerClass = isOfViewer ? ' viewer' : '';
  const sameDay = isSameDay ? `<p class="same-day">${timelineCopy.sameDay}</p>` : '';
  const bookButton =
    documentId == null
      ? ''
      : `<div class="fact-source"><button class="fact-book" type="button" data-book="${documentId}">${timelineCopy.originalBook}</button></div>`;
  const portraits = people.map((each) => monogramHtml(each)).join('');
  const namesHtml = names
    .map((name) => `<b class="fact-name">${escapedHtml(name)}</b>`)
    .join(timelineCopy.and);
  return `<li class="fact ${kind}${viewerClass}" data-family-side="${side}">${sameDay}<button class="fact-person" type="button" data-person="${personId}"><span class="portraits">${portraits}</span><span class="fact-text"><span>${namesHtml} ${verb}</span><small class="fact-detail">${detailHtml(details)}</small></span></button>${bookButton}</li>`;
}

function nowHtml(undatedCount: number): string {
  return `<li class="timeline-year now" data-year="${NOW}" style="--gap:${NOW_GAP_IN_PIXELS}px"><h3 class="year-label">${timelineCopy.today}</h3><div class="timeline-end"><p class="timeline-end-text">${withoutYearText(undatedCount)}</p><button class="button primary" type="button" data-element="timeline-tell" data-family-only>${timelineCopy.suggest}</button></div></li>`;
}

function yearHtml({ facts, gap, passedCount, year }: TimelineYear): string {
  const passedHtml =
    passedCount == null ? '' : `<p class="years-passed">${yearsLaterText(passedCount)}</p>`;
  const rows = facts.map((fact, index) => factHtml(fact, facts[index - 1] ?? null));
  return `<li class="timeline-year" data-year="${year}" style="--gap:${gap}px">${passedHtml}<h3 class="year-label">${year}</h3><ul class="year-facts">${rows.join('')}</ul></li>`;
}
