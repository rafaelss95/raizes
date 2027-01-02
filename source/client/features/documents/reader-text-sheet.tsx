import type { ReactNode } from 'react';
import { useDeferredValue, useRef } from 'react';
import type { ReadingSession } from '#source/client/scenes/documents/reading-session';
import type { ReadingView } from '#source/client/scenes/documents/reading-view';
import { viewState } from '#source/client/app/view-state';
import { ChoicePills, ChoicePillsLook } from '#source/client/design-system/choice-pills';
import { HelpNote } from '#source/client/design-system/help-note';
import { ReaderText } from '#source/client/design-system/reader-text';
import { SceneButton } from '#source/client/design-system/scene-button';
import { TextPart } from '#source/client/family/document-text';
import { personOf } from '#source/client/family/family-store';
import { DocumentLevelChoice } from '#source/client/features/documents/document-level-choice';
import { OldText, Sentences, TodayText } from '#source/client/features/documents/reading-texts';
import { TextTools, useCorrectRight } from '#source/client/features/documents/text-tools';
import {
  useReadingScroll,
  useSelectedText,
} from '#source/client/features/documents/use-reading-scroll';
import { ownerAndYear } from '#source/client/scenes/documents/document-owner';
import { selectedIds } from '#source/client/scenes/documents/text-places';
import { compareTexts } from '#source/client/texts/compare-texts';
import {
  documentTexts,
  lockedAsText,
  lockedTexts,
  textTabName,
} from '#source/client/texts/documents-texts';
import { panelCopy } from '#source/client/texts/panel-texts';

const shownTexts = {
  [TextPart.SUMMARY]: OldText,
  [TextPart.TODAY]: TodayText,
  [TextPart.TRANSCRIPTION]: OldText,
} satisfies Record<TextPart, typeof OldText>;
const tabs = ([TextPart.TRANSCRIPTION, TextPart.TODAY] as const).map((value) => ({
  text: textTabName(value),
  value,
}));

export function ReaderTextSheet({ session, view }: ReaderTextSheetProps): ReactNode {
  const isFrameShown = useDeferredValue(true, false);
  const scroller = useRef<HTMLDivElement>(null);
  useReadingScroll(scroller, session);
  useSelectedText(scroller, session);
  return (
    <ReaderText.Scroller
      onItem={(id) => {
        if (scroller.current != null && selectedIds(scroller.current).length === 0) {
          session.choose([id]);
        }
      }}
      onPerson={(id) => session.openPerson(id)}
      scroller={scroller}
    >
      <ReaderHead session={session} />
      {session.isLocked ? (
        <ReaderText.LockedNote>
          {session.isLockedForOther
            ? lockedAsText(personOf(viewState.rootId).name)
            : lockedTexts.note}
        </ReaderText.LockedNote>
      ) : null}
      {isFrameShown && !session.isLocked ? <OpenText session={session} view={view} /> : null}
    </ReaderText.Scroller>
  );
}

function OpenText({ session, view }: ReaderTextSheetProps): ReactNode {
  const { familyDocument } = session;
  const right = useCorrectRight(familyDocument);
  const ShownText = shownTexts[view.tab];
  const tools = (part: TextPart): ReactNode => (
    <TextTools part={part} right={right} session={session} view={view} />
  );
  return (
    <>
      <ReaderText.Compare>
        <SceneButton onPress={() => session.compare()} part="compare">
          {compareTexts.compareWithOther}
        </SceneButton>
      </ReaderText.Compare>
      <DocumentLevelChoice familyDocument={familyDocument} />
      <TextVersions session={session} view={view} />
      {familyDocument.passages.length === 0 ? null : (
        <ReaderText.HeadingRow>
          <ReaderText.Hint>{documentTexts.placeHint}</ReaderText.Hint>
          {tools(view.tab)}
        </ReaderText.HeadingRow>
      )}
      {view.spoken.part === TextPart.TRANSCRIPTION && !view.spoken.isGuiding ? (
        <ReaderText.VoiceHint>{documentTexts.literalVoice}</ReaderText.VoiceHint>
      ) : null}
      <ShownText view={view} />
      {familyDocument.todayText?.isPartial === true ? (
        <ReaderText.PartialNote>{documentTexts.partialText}</ReaderText.PartialNote>
      ) : null}
      <ReaderText.End>
        <ReaderText.HeadingRow>
          <ReaderText.Heading>{documentTexts.summary}</ReaderText.Heading>
          {tools(TextPart.SUMMARY)}
        </ReaderText.HeadingRow>
        <ReaderText.EndText>
          <Sentences part={TextPart.SUMMARY} view={view} />
        </ReaderText.EndText>
        <ReaderText.Location>{`${familyDocument.location}.`}</ReaderText.Location>
      </ReaderText.End>
    </>
  );
}

function ReaderHead({ session: { familyDocument } }: ReaderHeadProps): ReactNode {
  return (
    <>
      <ReaderText.Title>{familyDocument.title}</ReaderText.Title>
      <ReaderText.People>{ownerAndYear(familyDocument)}</ReaderText.People>
      {familyDocument.isClue === true ? (
        <ReaderText.Clue label={documentTexts.clue}>
          <HelpNote.Button label={documentTexts.clueHelp} mark={panelCopy.questionMark}>
            {documentTexts.clueExplanation}
          </HelpNote.Button>
        </ReaderText.Clue>
      ) : null}
    </>
  );
}

function TextVersions({ session, view }: ReaderTextSheetProps): ReactNode {
  const { passages, todayText } = session.familyDocument;
  if (todayText != null) {
    return (
      <ChoicePills
        chosen={view.tab}
        label={documentTexts.textVersions}
        look={ChoicePillsLook.TABS}
        onChoose={(tab) => session.chooseTab(tab)}
        options={tabs}
      />
    );
  }
  return passages.length === 0 ? null : (
    <ReaderText.TextName>{documentTexts.transcription}</ReaderText.TextName>
  );
}

type ReaderHeadProps = { session: ReadingSession };

type ReaderTextSheetProps = { session: ReadingSession; view: ReadingView };
