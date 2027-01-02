import type { ReactNode } from 'react';
import type { Inquiry } from '#source/client/family/family-types';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { Section, SectionLook } from '#source/client/design-system/section';
import { JournalRows } from '#source/client/features/common/journal-rows';
import { inquiryRow } from '#source/client/journal/inquiry-row';
import { inquirySections } from '#source/client/journal/inquiry-sections';
import { journalTexts, statusTexts } from '#source/client/texts/journal-texts';

export function InquiryList({ inquiries, now, onOpenInquiry }: InquiryListProps): ReactNode {
  return inquiries.length === 0 ? (
    <EmptyState
      hint={journalTexts.emptyInquiriesHint}
      picture={EmptyPicture.LETTER}
      title={journalTexts.emptyInquiries}
    />
  ) : (
    inquirySections(inquiries).map(({ inquiries: listed, status }) => (
      <Section
        count={listed.length}
        key={status}
        look={SectionLook.PINNED}
        title={statusTexts[status]}
      >
        <JournalRows
          onOpenInquiry={onOpenInquiry}
          rows={listed.map((inquiry) => inquiryRow(inquiry, now))}
        />
      </Section>
    ))
  );
}

type InquiryListProps = {
  inquiries: ReadonlyArray<Inquiry>;
  now: Date;
  onOpenInquiry: (id: string) => void;
};
