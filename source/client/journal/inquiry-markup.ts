import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Inquiry, InquiryStep } from '#source/client/family/family-types';
import type { JournalRow } from '#source/client/journal/journal-row';
import { adminLockHtml } from '#source/client/access/admin-badge';
import { findPerson } from '#source/client/family/family-store';
import {
  daysSince,
  inquiryStatus,
  inquiryStatuses,
  isClosed,
} from '#source/client/journal/inquiry-status';
import { ChipTone, chipHtml, journalRowHtml } from '#source/client/journal/journal-row';
import { escapedHtml } from '#source/client/page/dom';
import { questionFor } from '#source/client/questions/questions';
import {
  closedTexts,
  journalTexts,
  shortDayText,
  statusTexts,
  stepTexts,
  waitingText,
} from '#source/client/texts/journal-texts';
import { EmptyDrawing, emptyListHtml } from '#source/client/windows/empty-list';

export function inquiryHtml(inquiry: Inquiry, now: Date): string {
  const { contacts = [], cost = '', institution, nextStep, personIds, steps, topic } = inquiry;
  const facts = [
    [journalTexts.nextStep, escapedHtml(nextStep)],
    [journalTexts.cost, escapedHtml(cost)],
    [journalTexts.people, personIds.map((id) => personHtml(id)).join('')],
    [
      `${journalTexts.contact} ${adminLockHtml(true)}`,
      contacts
        .map(({ email, name = '' }) => `<div>${escapedHtml(`${name} ${email}`.trim())}</div>`)
        .join(''),
    ],
  ] as const;
  const rows = facts.flatMap(([label, html]) =>
    html.length === 0
      ? []
      : [
          `<div class="question-fact"><dt class="question-fact-label">${label}</dt><dd>${html}</dd></div>`,
        ],
  );
  const events = steps.toReversed().map((step) => stepHtml(step));
  return [
    `<h3 class="question-title">${escapedHtml(institution)}</h3>`,
    `<p class="hint">${escapedHtml(topic)}</p>`,
    `<p class="journal-status">${statusTexts[inquiryStatus(inquiry)]} ${inquiryChipHtml(inquiry, now) ?? ''}</p>`,
    `<section class="suggestion-section"><h3 class="suggestion-section-title">${journalTexts.summary}</h3><dl class="question-facts">${rows.join('')}</dl></section>`,
    events.length === 0
      ? ''
      : `<section class="suggestion-section"><h3 class="suggestion-section-title">${journalTexts.events}</h3><ol class="journal-line">${events.join('')}</ol></section>`,
  ].join('');
}

export function inquiryListHtml(inquiries: ReadonlyArray<Inquiry>, now: Date): string {
  if (inquiries.length === 0) {
    return emptyListHtml({
      drawing: EmptyDrawing.LETTER,
      hint: journalTexts.emptyInquiriesHint,
      title: journalTexts.emptyInquiries,
    });
  }
  return inquiryStatuses
    .map((status) => {
      const listed = inquiries.filter((inquiry) => inquiryStatus(inquiry) === status);
      const rows = listed.map((inquiry) => journalRowHtml(inquiryRow(inquiry, now)));
      return listed.length === 0
        ? ''
        : `<section class="question-section"><h3 class="question-section-title">${statusTexts[status]} <small class="question-count">${String(listed.length)}</small></h3><ul class="journal-rows">${rows.join('')}</ul></section>`;
    })
    .join('');
}

export function inquiryRow(inquiry: Inquiry, now: Date): JournalRow {
  const { id, institution, nextStep, topic } = inquiry;
  return {
    chipHtml: inquiryChipHtml(inquiry, now) ?? '',
    details: isClosed(inquiry) ? [] : [[journalTexts.now, nextStep]],
    inquiryId: id,
    text: topic,
    title: institution,
  };
}

function inquiryChipHtml(inquiry: Inquiry, now: Date): string | null {
  const last = inquiry.steps.at(-1);
  if (last == null) {
    return null;
  }
  return isClosed(inquiry)
    ? chipHtml(closedTexts[last.kind], ChipTone.QUIET)
    : chipHtml(waitingText(daysSince(last.date, now)), ChipTone.WAITING);
}

function personHtml(id: string): string {
  const name = escapedHtml(findPerson(id)?.name ?? '');
  const question = questionFor(id);
  return question == null
    ? `<div>${name}</div>`
    : `<button class="journal-person" data-question-id="${escapedHtml(question.id)}" type="button">${name}</button>`;
}

function stepHtml({ date, kind, text = '' }: InquiryStep): string {
  const day = instantOrNull(`${date}T12:00:00Z`);
  const time =
    day == null
      ? ''
      : `<time class="journal-event-text" datetime="${escapedHtml(date)}">${shortDayText(day)}</time>`;
  const words = text.length === 0 ? '' : `<p class="journal-event-text">${escapedHtml(text)}</p>`;
  return `<li class="journal-event"><b>${stepTexts[kind]}</b>${time}${words}</li>`;
}
