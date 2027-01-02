import type { Inquiry } from '#source/client/family/family-types';
import type { InquiryStatus } from '#source/client/journal/inquiry-status';
import { inquiryStatus, inquiryStatuses } from '#source/client/journal/inquiry-status';

export function inquirySections(inquiries: ReadonlyArray<Inquiry>): ReadonlyArray<InquirySection> {
  const byStatus = Map.groupBy(inquiries, (inquiry) => inquiryStatus(inquiry));
  return inquiryStatuses.flatMap((status) => {
    const listed = byStatus.get(status);
    return listed == null ? [] : [{ inquiries: listed, status }];
  });
}

type InquirySection = { inquiries: ReadonlyArray<Inquiry>; status: InquiryStatus };
