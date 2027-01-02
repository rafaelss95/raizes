import type { ReactNode } from 'react';
import type { FamilySuggestion } from '#source/client/suggestions/suggestions-client';
import { pageAction } from '#source/client/app/page-actions';
import { changedPart } from '#source/client/corrections/changed-part';
import { Button } from '#source/client/design-system/button';
import { DetailLine } from '#source/client/design-system/detail-line';
import { MessageAuthor, MessageLook, MessageText } from '#source/client/design-system/message';
import { MessageEvents } from '#source/client/design-system/message-events';
import { Section, SectionLook } from '#source/client/design-system/section';
import { ComparedText, TextComparison } from '#source/client/design-system/text-comparison';
import { Paragraph } from '#source/client/design-system/typography';
import { documentText } from '#source/client/family/document-text';
import { family, findPerson } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { FileLink, FileName } from '#source/client/features/common/sent-file';
import { StatusLine } from '#source/client/features/suggestions/status-line';
import { recordedFacts } from '#source/client/suggestions/suggestion-facts';
import { correctionTexts } from '#source/client/texts/correction-texts';
import { fullMomentText } from '#source/client/texts/moment-texts';
import { eventText, suggestionsTexts } from '#source/client/texts/suggestions-texts';

export function SuggestionDetail({
  isReviewer,
  onClose,
  suggestion,
}: SuggestionDetailProps): ReactNode {
  const { actionText, authorName, createdAt, documentPart, files, message, status } = suggestion;
  return (
    <>
      <MessageAuthor
        letters={initials(authorName)}
        moment={fullMomentText(createdAt) ?? ''}
        name={authorName}
      />
      {actionText == null ? null : (
        <MessageText look={MessageLook.ACTION}>{actionText}</MessageText>
      )}
      {suggestion.recollectionId.length === 0 ? null : (
        <MessageText look={MessageLook.ASKED}>{suggestion.subject}</MessageText>
      )}
      {documentPart == null ? <MessageText look={MessageLook.BODY}>{message}</MessageText> : null}
      {files.length === 0 ? null : (
        <Section look={SectionLook.PLAIN} title={suggestionsTexts.files}>
          {files.map((file) =>
            isReviewer ? (
              <FileLink file={file} key={file.id} />
            ) : (
              <FileName file={file} key={file.id} />
            ),
          )}
        </Section>
      )}
      <Conversation suggestion={suggestion} />
      <Subject onClose={onClose} suggestion={suggestion} />
      <StatusLine isReviewer={isReviewer} status={status} />
    </>
  );
}

function Conversation({ suggestion: { events } }: SuggestionPartProps): ReactNode {
  return events.length === 0 ? null : (
    <Section look={SectionLook.PLAIN} title={suggestionsTexts.conversation}>
      <MessageEvents.Root>
        {events.map(({ createdAt, id, kind, message }) => (
          <MessageEvents.Item
            date={createdAt}
            key={id}
            moment={fullMomentText(createdAt) ?? ''}
            text={message}
            title={eventText(kind)}
          />
        ))}
      </MessageEvents.Root>
    </Section>
  );
}

function Subject({ onClose, suggestion }: SubjectProps): ReactNode {
  const { documentId, documentPart, message, personId, subject } = suggestion;
  if (documentPart != null) {
    const familyDocument = family().documents.find(({ id }) => id === documentId);
    const current = familyDocument == null ? '' : documentText(familyDocument, documentPart);
    return (
      <Section look={SectionLook.PLAIN} title={subject}>
        <Comparison current={current} suggested={message} />
      </Section>
    );
  }
  const person = findPerson(personId);
  return person == null ? (
    <Section look={SectionLook.PLAIN} title={suggestionsTexts.subject}>
      <Paragraph>{subject}</Paragraph>
    </Section>
  ) : (
    <Section look={SectionLook.PLAIN} title={suggestionsTexts.current}>
      {recordedFacts(person).map(({ label, text }) => (
        <DetailLine key={label} label={label}>
          {text}
        </DetailLine>
      ))}
      <Button
        onPress={() => {
          onClose();
          pageAction('openPerson')(person.id);
        }}
      >
        {suggestionsTexts.openPerson}
      </Button>
    </Section>
  );
}

function Comparison({ current, suggested }: ComparisonProps): ReactNode {
  const before = changedPart(current, suggested);
  const after = changedPart(suggested, current);
  return (
    <TextComparison>
      <ComparedText
        changed={before.changed}
        end={before.end}
        start={before.start}
        title={correctionTexts.current}
      />
      <ComparedText
        changed={after.changed}
        end={after.end}
        start={after.start}
        title={correctionTexts.suggested}
      />
    </TextComparison>
  );
}

type ComparisonProps = { current: string; suggested: string };

type SubjectProps = { onClose: () => void; suggestion: FamilySuggestion };

type SuggestionDetailProps = {
  isReviewer: boolean;
  onClose: () => void;
  suggestion: FamilySuggestion;
};

type SuggestionPartProps = { suggestion: FamilySuggestion };
