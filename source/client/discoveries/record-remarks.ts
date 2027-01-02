import type { DiscoveryCard } from '#source/client/discoveries/discovery-card';
import type { RecordName } from '#source/client/family/family-types';
import { family } from '#source/client/family/family-store';

export function withRemark(
  card: Partial<DiscoveryCard>,
  record: RecordName,
  subjectId: string | null,
): Partial<DiscoveryCard> {
  const { recordRemarks = [] } = family();
  const remark = recordRemarks.find(
    (candidate) => candidate.record === record && candidate.subjectId === subjectId,
  );
  if (remark == null) {
    return card;
  }
  const { text = '', warnings = [] } = card;
  const texts = [text, remark.text ?? ''].filter((part) => part.length > 0);
  return { ...card, text: texts.join(' '), warnings: [warnings, remark.warning ?? []].flat() };
}
