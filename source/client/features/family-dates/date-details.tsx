import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { closeWindow, WindowName } from '#source/client/app/open-windows';
import { pageAction } from '#source/client/app/page-actions';
import { Button, ButtonSize } from '#source/client/design-system/button';
import { DateActions, DateSentence } from '#source/client/design-system/date-parts';
import { DetailLine } from '#source/client/design-system/detail-line';
import { SourceButton, SourceLink } from '#source/client/design-system/source-link';
import { brazilianToday } from '#source/client/family-dates/brazilian-day';
import { dateDetails } from '#source/client/family-dates/date-details';
import { isLockedDocument } from '#source/client/family/document-access';
import { documentLabel } from '#source/client/family/document-label';
import { shownDocuments } from '#source/client/scenes/documents/shown-documents';
import { dateDetailsTexts } from '#source/client/texts/date-sentences-texts';
import { sourceLinkText } from '#source/client/texts/documents-texts';

export function DateDetails({ dateKey }: DateDetailsProps): ReactNode {
  const details = useMemo(() => dateDetails(dateKey, brazilianToday()), [dateKey]);
  if (details == null) {
    return null;
  }
  const { actions, lines, sentence, sources } = details;
  return (
    <>
      {sentence.length === 0 ? null : <DateSentence>{sentence}</DateSentence>}
      {lines.map(({ label, text }) => (
        <DetailLine key={label} label={label}>
          {text}
        </DetailLine>
      ))}
      <Sources sources={sources.filter((source) => isShown(source))} />
      <DateActions>
        {actions.map(({ personId, text }) => (
          <Button
            key={personId}
            menuTarget={personId}
            onPress={() => {
              closeWindow(WindowName.DATES);
              pageAction('openPerson')(personId);
            }}
            size={ButtonSize.ROOMY}
          >
            {text}
          </Button>
        ))}
      </DateActions>
    </>
  );
}

function Source({ source }: SourceProps): ReactNode {
  const familyDocument = shownDocuments().find(({ id }) => id === source);
  return familyDocument == null ? (
    <SourceLink address={source}>{sourceLinkText(source)}</SourceLink>
  ) : (
    <SourceButton
      isLocked={isLockedDocument(familyDocument)}
      onPress={() => pageAction('openDocument')(source)}
    >
      {documentLabel(familyDocument)}
    </SourceButton>
  );
}

function Sources({ sources }: SourcesProps): ReactNode {
  const { document, documents } = dateDetailsTexts;
  return sources.length === 0 ? null : (
    <DetailLine label={sources.length === 1 ? document : documents}>
      {sources.map((source) => (
        <Source key={source} source={source} />
      ))}
    </DetailLine>
  );
}

function isShown(source: string): boolean {
  return URL.canParse(source) || shownDocuments().some(({ id }) => id === source);
}

type DateDetailsProps = { dateKey: string };

type SourceProps = { source: string };

type SourcesProps = { sources: ReadonlyArray<string> };
