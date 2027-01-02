import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import type { Inquiry } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { setFamily } from '#source/client/family/family-store';
import { InquiryStepKind } from '#source/client/family/family-types';
import { InquiryDetail } from '#source/client/features/common/inquiry-detail';
import { InquiryList } from '#source/client/features/common/inquiry-list';
import { InquiryStatus } from '#source/client/journal/inquiry-status';
import { questionFor } from '#source/client/questions/questions';
import { adminBadgeTexts } from '#source/client/texts/access-role-texts';
import {
  journalTexts,
  shortDayText,
  statusTexts,
  stepTexts,
  waitingText,
} from '#source/client/texts/journal-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { roleAs } from '#tests/support/access-role';
import { inquiryOf } from '#tests/support/journal-entries';
import { questionFamily } from '#tests/support/question-family';

const DAYS_WAITED = 4;
const NOW = new Date('2026-03-05T12:00:00Z');
const ignored = vi.fn<(id: string) => void>();
const sent = { date: '2026-03-01', kind: InquiryStepKind.SENT, text: 'Asked for the book' };

function show(inquiry: Inquiry, onOpenQuestion = ignored): string {
  const { container } = render(
    <InquiryDetail inquiry={inquiry} now={NOW} onOpenQuestion={onOpenQuestion} />,
  );
  return container.textContent;
}

test('tells what was asked, to whom, and what happened, the latest first', () => {
  setFamily(questionFamily());
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  const received = { date: '2026-03-02', kind: InquiryStepKind.RECEIVED };
  const contacts = [{ email: 'clerk@example.test', name: 'Lia' }, { email: 'desk@example.test' }];
  const text = show(inquiryOf([sent, received], { contacts, cost: 'R$ 30' }));
  expect(screen.getByRole('heading', { name: 'Harbour Archive' })).toBeVisible();
  expect(text).toContain(statusTexts[InquiryStatus.WAITING]);
  expect(text).toContain(waitingText(DAYS_WAITED - 1));
  expect(screen.getByText('R$ 30')).toBeVisible();
  expect(screen.getByText('Lia clerk@example.test')).toBeVisible();
  expect(screen.getByText('desk@example.test')).toBeVisible();
  expect(screen.getByText(adminBadgeTexts.soleAdministrator)).toBeInTheDocument();
  const [latest, first] = screen.getAllByRole('listitem');
  expect(latest).toHaveTextContent(stepTexts[InquiryStepKind.RECEIVED]);
  expect(first).toHaveTextContent('Asked for the book');
  expect(first).toHaveTextContent(shortDayText(new Date('2026-03-01T12:00:00Z')));
});

test('opens the question of a person who has one', () => {
  setFamily(questionFamily());
  const onOpenQuestion = vi.fn<(id: string) => void>();
  show(inquiryOf([], { personIds: ['grandfather'] }), onOpenQuestion);
  screen.getByRole('button').click();
  expect(onOpenQuestion).toHaveBeenCalledExactlyOnceWith(questionFor('grandfather')?.id);
});

test('leaves out what an idea does not have yet', () => {
  const text = show(inquiryOf([], { nextStep: '', personIds: [] }));
  expect(text).not.toContain(journalTexts.nextStep);
  expect(text).not.toContain(journalTexts.contact);
  expect(text).not.toContain(journalTexts.events);
});

test('groups what was asked by status and opens one', () => {
  const onOpenInquiry = vi.fn<(id: string) => void>();
  const inquiries = [inquiryOf([], { id: 'idea', institution: 'Idea Archive' }), inquiryOf([sent])];
  render(<InquiryList inquiries={inquiries} now={NOW} onOpenInquiry={onOpenInquiry} />);
  expect(screen.getAllByRole('heading').map(({ textContent }) => textContent)).toStrictEqual([
    `${statusTexts[InquiryStatus.WAITING]} 1`,
    `${statusTexts[InquiryStatus.IDEA]} 1`,
  ]);
  screen.getByRole('button', { name: /^Harbour Archive/u }).click();
  expect(onOpenInquiry).toHaveBeenCalledExactlyOnceWith('harbour');
});

test('says when nothing was asked', () => {
  render(<InquiryList inquiries={[]} now={NOW} onOpenInquiry={ignored} />);
  expect(screen.getByText(journalTexts.emptyInquiries)).toBeVisible();
});
