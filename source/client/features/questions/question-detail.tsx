import type { ReactNode } from 'react';
import { useRef } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { Question } from '#source/client/questions/questions';
import type { QuestionsState } from '#source/client/questions/questions-flow';
import { pageAction } from '#source/client/app/page-actions';
import { ignoreFailure } from '#source/client/controls/elements';
import { IconButton } from '#source/client/design-system/button';
import { ClueRows, ClueTone } from '#source/client/design-system/clue-row';
import { FactList } from '#source/client/design-system/fact-list';
import { Hint } from '#source/client/design-system/form';
import { CopyIcon } from '#source/client/design-system/icon';
import { Section, SectionLook } from '#source/client/design-system/section';
import { RouteList, SheetHeading, TextCards } from '#source/client/design-system/sheet-parts';
import { Paragraph } from '#source/client/design-system/typography';
import { findPerson, isGuest } from '#source/client/family/family-store';
import { Attempts } from '#source/client/features/common/attempts';
import { PrivatePart } from '#source/client/features/questions/private-part';
import { agentPrompt, documentsAbout, documentStem } from '#source/client/questions/agent-prompt';
import { copyPrompt } from '#source/client/questions/copy-prompt';
import { canReviewQuestion } from '#source/client/questions/question-right';
import { questionPeople } from '#source/client/questions/question-row';
import { gapText, knownFacts, routeText } from '#source/client/questions/question-title';
import { openFrom } from '#source/client/questions/questions-flow';
import { missingText, questionsTexts } from '#source/client/texts/questions-texts';

export function QuestionDetail({ question, state }: QuestionDetailProps): ReactNode {
  const { gaps, personId } = question;
  const { journal, openedAt } = state;
  const prompt = useRef<HTMLParagraphElement>(null);
  const person = findPerson(personId);
  const isReviewable = canReviewQuestion(question, state.role);
  return (
    <>
      <SheetHeading title={question.title}>
        {isReviewable ? (
          <IconButton
            icon={CopyIcon}
            label={questionsTexts.copy}
            onPress={() => {
              copyPrompt(agentPrompt(question), prompt.current).catch(ignoreFailure);
            }}
          />
        ) : null}
      </SheetHeading>
      {gaps.length === 0 ? null : <Hint>{missingText(gaps.map((gap) => gapText(gap)))}</Hint>}
      {person == null ? null : <KnownFacts person={person} />}
      <Clues question={question} returnedId={state.returnedHypothesisId} />
      {journal == null ? null : (
        <Attempts
          journal={journal}
          now={openedAt}
          onOpenInquiry={openFrom}
          personIds={questionPeople(question)}
        />
      )}
      {personId == null ? null : <Where person={person} question={question} />}
      <TextSection texts={person?.notes ?? []} title={questionsTexts.notes} />
      <TextSection
        texts={documentsAbout(personId).map(({ title }) => documentStem(title))}
        title={questionsTexts.consulted}
      />
      {isReviewable ? <PrivatePart promptAt={prompt} question={question} state={state} /> : null}
    </>
  );
}

function Clues({ question, returnedId }: CluesProps): ReactNode {
  const { hypotheses, id: questionId } = question;
  const isReadOnly = isGuest();
  return hypotheses.length === 0 ? null : (
    <Section look={SectionLook.PLAIN} title={questionsTexts.hypotheses}>
      <ClueRows.Root>
        {hypotheses.map(({ badge, bodyHtml, id, isClue, title }) => (
          <ClueRows.Item
            badge={badge}
            hasFocus={id === returnedId}
            html={bodyHtml}
            key={id}
            onPress={
              isReadOnly ? null : (): void => pageAction('openHypothesisReview')(id, questionId)
            }
            title={title}
            tone={isClue ? ClueTone.WARNING : ClueTone.USUAL}
          />
        ))}
      </ClueRows.Root>
      <Hint>{questionsTexts.hypothesesHint}</Hint>
    </Section>
  );
}

function KnownFacts({ person }: KnownFactsProps): ReactNode {
  const facts = knownFacts(person);
  return facts.length === 0 ? null : (
    <Section look={SectionLook.PLAIN} title={questionsTexts.known}>
      <FactList.Root>
        {facts.map(({ label, text }) => (
          <FactList.Item key={label} label={label}>
            {text}
          </FactList.Item>
        ))}
      </FactList.Root>
    </Section>
  );
}

function TextSection({ texts, title }: TextSectionProps): ReactNode {
  return texts.length === 0 ? null : (
    <Section look={SectionLook.PLAIN} title={title}>
      <TextCards.Root>
        {[...new Set(texts)].map((text) => (
          <TextCards.Item key={text}>{text}</TextCards.Item>
        ))}
      </TextCards.Root>
    </Section>
  );
}

function Where({ person, question: { routes } }: WhereProps): ReactNode {
  const searchHint = person?.searchHint;
  const hint = searchHint == null ? null : <Paragraph>{searchHint}</Paragraph>;
  return (
    <Section look={SectionLook.PLAIN} title={questionsTexts.where}>
      {hint}
      {routes.length === 0 ? (
        <WithoutRoutes hasHint={hint != null} />
      ) : (
        <>
          <RouteList.Root>
            {routes.map((route, index) => {
              const { collections, reason, title, where } = routeText(route);
              return (
                <RouteList.Item
                  key={`${String(index)} ${title}`}
                  place={where}
                  reason={reason}
                  shelf={collections}
                  title={title}
                />
              );
            })}
          </RouteList.Root>
          <Hint>{questionsTexts.whereHint}</Hint>
        </>
      )}
    </Section>
  );
}

function WithoutRoutes({ hasHint }: WithoutRoutesProps): ReactNode {
  return hasHint ? null : <Hint>{questionsTexts.withoutClue}</Hint>;
}

type CluesProps = { question: Question; returnedId: string | null };

type KnownFactsProps = { person: Person };

type QuestionDetailProps = { question: Question; state: QuestionsState };

type TextSectionProps = { texts: ReadonlyArray<string>; title: string };

type WhereProps = { person: Person | null; question: Question };

type WithoutRoutesProps = { hasHint: boolean };
