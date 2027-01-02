import type { ReactNode } from 'react';
import { instantOrNull } from '@rafaelss95/toolkit/parsed-date';
import type { Inquiry } from '#source/client/family/family-types';
import { DotLine } from '#source/client/design-system/dot-line';
import { FactList } from '#source/client/design-system/fact-list';
import { LineButton } from '#source/client/design-system/line-button';
import { RecordHead } from '#source/client/design-system/record-head';
import { Section, SectionLook } from '#source/client/design-system/section';
import { ToneChip } from '#source/client/design-system/tone-chip';
import { Paragraph } from '#source/client/design-system/typography';
import { findPerson } from '#source/client/family/family-store';
import { AdminLock } from '#source/client/features/common/admin-lock';
import { inquiryChip } from '#source/client/journal/inquiry-row';
import { inquiryStatus } from '#source/client/journal/inquiry-status';
import { questionFor } from '#source/client/questions/questions';
import {
  journalTexts,
  shortDayText,
  statusTexts,
  stepTexts,
} from '#source/client/texts/journal-texts';

export function InquiryDetail({ inquiry, now, onOpenQuestion }: InquiryDetailProps): ReactNode {
  const { contacts = [], cost = '', institution, nextStep, personIds, steps, topic } = inquiry;
  const chip = inquiryChip(inquiry, now);
  return (
    <>
      <RecordHead
        chip={chip == null ? null : <ToneChip tone={chip.tone}>{chip.text}</ToneChip>}
        status={statusTexts[inquiryStatus(inquiry)]}
        text={topic}
        title={institution}
      />
      <Section look={SectionLook.PLAIN} title={journalTexts.summary}>
        <FactList.Root>
          {nextStep.length === 0 ? null : (
            <FactList.Item label={journalTexts.nextStep}>{nextStep}</FactList.Item>
          )}
          {cost.length === 0 ? null : (
            <FactList.Item label={journalTexts.cost}>{cost}</FactList.Item>
          )}
          {personIds.length === 0 ? null : (
            <FactList.Item label={journalTexts.people}>
              {personIds.map((id) => (
                <AskedPerson id={id} key={id} onOpenQuestion={onOpenQuestion} />
              ))}
            </FactList.Item>
          )}
          {contacts.length === 0 ? null : (
            <FactList.Item label={journalTexts.contact} mark={<AdminLock isOwnerOnly />}>
              {contacts.map(({ email, name = '' }) => (
                <Paragraph key={email}>{`${name} ${email}`.trim()}</Paragraph>
              ))}
            </FactList.Item>
          )}
        </FactList.Root>
      </Section>
      {steps.length === 0 ? null : (
        <Section look={SectionLook.PLAIN} title={journalTexts.events}>
          <Steps steps={steps} />
        </Section>
      )}
    </>
  );
}

function AskedPerson({ id, onOpenQuestion }: AskedPersonProps): ReactNode {
  const name = findPerson(id)?.name ?? '';
  const question = questionFor(id);
  return question == null ? (
    <Paragraph>{name}</Paragraph>
  ) : (
    <LineButton onPress={() => onOpenQuestion(question.id)}>{name}</LineButton>
  );
}

function Steps({ steps }: StepsProps): ReactNode {
  return (
    <DotLine.Root>
      {steps.toReversed().map(({ date, kind, text = '' }, index) => {
        const day = instantOrNull(`${date}T12:00:00Z`);
        return (
          <DotLine.Item
            date={date}
            key={`${String(index)} ${date}`}
            moment={day == null ? null : shortDayText(day)}
            text={text}
            title={stepTexts[kind]}
          />
        );
      })}
    </DotLine.Root>
  );
}

type AskedPersonProps = { id: string; onOpenQuestion: (id: string) => void };

type InquiryDetailProps = { inquiry: Inquiry; now: Date; onOpenQuestion: (id: string) => void };

type StepsProps = Pick<Inquiry, 'steps'>;
