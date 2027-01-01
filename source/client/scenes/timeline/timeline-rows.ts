import type { FamilyDocument } from '#source/client/family/family-types';
import type { Fact } from '#source/client/scenes/timeline/timeline-facts';
import type { ListSection } from '#source/client/windows/growing-list';
import { isViewer } from '#source/client/app/viewer';
import { familySide } from '#source/client/family/family-side';
import { family } from '#source/client/family/family-store';
import { groupedBy } from '#source/client/family/grouped';
import { monogramHtml } from '#source/client/family/monogram';
import { nameWithSurname } from '#source/client/family/names';
import { roleInList } from '#source/client/family/people-list';
import { byGender } from '#source/client/family/relatives';
import { escapedHtml } from '#source/client/page/dom';
import { FactKind, collectFacts } from '#source/client/scenes/timeline/timeline-facts';
import {
  coupleHtml,
  diedText,
  documentTitlePatterns,
  factDateText,
  timelineCopy,
  withoutYearText,
  yearsLaterText,
} from '#source/client/texts/timeline-texts';
import { plainSection } from '#source/client/windows/growing-list';

const LONG_SILENCE_IN_YEARS = 8;
const NOW_GAP_IN_PIXELS = 44;
export const NOW = 'now';

export function timelineList(): ReadonlyArray<ListSection> {
  const facts = collectFacts();
  const years = [...groupedBy(facts, ({ year }) => year)];
  const allYears = years.map(([year]) => year);
  const datedPeople = new Set(facts.flatMap(({ people }) => people));
  const rows = years.map(
    ([year, factsOfYear], index) =>
      (): string =>
        yearHtml(year, factsOfYear, allYears[index - 1] ?? null),
  );
  return [
    rows.map((row) => ({ closing: '', opening: '', rows: [row] })),
    plainSection(nowHtml(family().people.length - datedPeople.size)),
  ].flat();
}

function detailHtml(fact: Fact): string {
  const { day, isApproximate, kind, month, people, place } = fact;
  const [id = ''] = people;
  const approximate = isApproximate ? timelineCopy.approximateYear : '';
  const date = month === 0 ? approximate : factDateText(day, month);
  const role = kind === FactKind.MARRIAGE || isViewer(id) ? '' : roleInList(id);
  const parts = [date, place, role].filter((part) => part.length > 0);
  return parts
    .map((part, index) => {
      const separator = index < parts.length - 1 ? ' ·' : '';
      return `<span class="fact-detail-part">${escapedHtml(part)}${separator}</span>`;
    })
    .join(' ');
}

function documentOf({ kind, people }: Fact): FamilyDocument | null {
  if (kind !== FactKind.BAPTISM && kind !== FactKind.MARRIAGE) {
    return null;
  }
  const title = documentTitlePatterns[kind];
  const { documents } = family();
  return (
    documents.find(
      (document) =>
        title.test(document.title) && people.every((id) => document.people.includes(id)),
    ) ?? null
  );
}

function factHtml(fact: Fact, before: Fact | null): string {
  const [id = ''] = fact.people;
  const isSameDay =
    before != null && fact.day > 0 && before.day === fact.day && before.month === fact.month;
  const viewerClass = fact.kind === FactKind.BIRTH && isViewer(id) ? ' viewer' : '';
  const sameDay = isSameDay ? `<p class="same-day">${timelineCopy.sameDay}</p>` : '';
  const book = documentOf(fact);
  const bookButton =
    book == null
      ? ''
      : `<div class="fact-source"><button class="fact-book" type="button" data-book="${book.id}">${timelineCopy.originalBook}</button></div>`;
  const portraits = fact.people.map((personId) => monogramHtml(personId)).join('');
  return `<li class="fact ${fact.kind}${viewerClass}" data-family-side="${familySide(id) ?? 'root'}">${sameDay}<button class="fact-person" type="button" data-person="${id}"><span class="portraits">${portraits}</span><span class="fact-text"><span>${sentenceHtml(fact)}</span><small class="fact-detail">${detailHtml(fact)}</small></span></button>${bookButton}</li>`;
}

function nowHtml(undatedCount: number): string {
  return `<li class="timeline-year now" data-year="${NOW}" style="--gap:${NOW_GAP_IN_PIXELS}px"><h3 class="year-label">${timelineCopy.today}</h3><div class="timeline-end"><p class="timeline-end-text">${withoutYearText(undatedCount)}</p><button class="button primary" type="button" data-element="timeline-tell" data-family-only>${timelineCopy.suggest}</button></div></li>`;
}

function sentenceHtml({ age, kind, people }: Fact): string {
  const [id = ''] = people;
  const who = `<b class="fact-name">${isViewer(id) ? timelineCopy.you : escapedHtml(nameWithSurname(id))}</b>`;
  switch (kind) {
    case FactKind.BAPTISM:
      return `${who} ${byGender(id, timelineCopy.baptized)}`;
    case FactKind.BIRTH:
      return `${who} ${timelineCopy.wasBorn}`;
    case FactKind.DEATH:
      return `${who} ${diedText(age)}`;
    case FactKind.MARRIAGE:
      return `${coupleHtml(people.map((person) => escapedHtml(nameWithSurname(person))))} ${timelineCopy.married}`;
  }
}

function yearHtml(year: number, facts: ReadonlyArray<Fact>, before: number | null): string {
  const passed = before == null ? 0 : year - before;
  const gap = before == null ? 0 : Math.round(Math.min(150, 26 + passed * 5));
  const passedHtml =
    passed >= LONG_SILENCE_IN_YEARS ? `<p class="years-passed">${yearsLaterText(passed)}</p>` : '';
  const rows = facts.map((fact, index) => factHtml(fact, facts[index - 1] ?? null));
  return `<li class="timeline-year" data-year="${year}" style="--gap:${gap}px">${passedHtml}<h3 class="year-label">${year}</h3><ul class="year-facts">${rows.join('')}</ul></li>`;
}
