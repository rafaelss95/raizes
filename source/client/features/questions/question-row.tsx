import type { ReactNode } from 'react';
import type { Question } from '#source/client/questions/questions';
import { RingRows } from '#source/client/design-system/ring-rows';
import { questionRow } from '#source/client/questions/question-row';
import { openFrom } from '#source/client/questions/questions-flow';

export function QuestionRow({ question }: QuestionRowProps): ReactNode {
  const { color, details, id, letters, title } = questionRow(question);
  return (
    <RingRows.Item
      color={color}
      details={details}
      letters={letters}
      onPress={() => openFrom(id)}
      title={title}
    />
  );
}

type QuestionRowProps = { question: Question };
