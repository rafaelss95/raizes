import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { GrowingSection } from '#source/client/design-system/growing-list';
import type { QuestionKinds } from '#source/client/questions/kind-filter';
import type { Question } from '#source/client/questions/questions';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { GrowingList } from '#source/client/design-system/growing-list';
import { RingRows } from '#source/client/design-system/ring-rows';
import { Section, SectionLook } from '#source/client/design-system/section';
import { QuestionRow } from '#source/client/features/questions/question-row';
import { questionSections } from '#source/client/questions/question-section';
import { questions } from '#source/client/questions/questions';
import { questionsTexts, sectionTexts } from '#source/client/texts/questions-texts';

export function QuestionList({ kinds }: QuestionListProps): ReactNode {
  const listed = questions();
  const sections = useMemo(() => listSections(listed, kinds), [kinds, listed]);
  return listed.length === 0 ? (
    <EmptyState
      hint={questionsTexts.emptyQuestionsHint}
      picture={EmptyPicture.QUESTION}
      title={questionsTexts.emptyQuestions}
    />
  ) : (
    <GrowingList sections={sections} />
  );
}

function drawnRow(question: Question): ReactNode {
  return <QuestionRow key={question.id} question={question} />;
}

function listSections(
  listed: ReadonlyArray<Question>,
  kinds: QuestionKinds,
): ReadonlyArray<GrowingSection> {
  const questionsByKind = Map.groupBy(listed, ({ section }) => section);
  return (kinds ?? questionSections).map((kind) => {
    const found = questionsByKind.get(kind) ?? [];
    return {
      frame: (rows): ReactNode =>
        kinds?.length === 1 ? (
          <RingRows.Root>{rows}</RingRows.Root>
        ) : (
          <Section count={found.length} look={SectionLook.PINNED} title={sectionTexts[kind]}>
            <RingRows.Root>{rows}</RingRows.Root>
          </Section>
        ),
      key: kind,
      rows: found.map((question) => () => drawnRow(question)),
    };
  });
}

type QuestionListProps = { kinds: QuestionKinds };
