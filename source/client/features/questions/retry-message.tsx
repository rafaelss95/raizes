import type { ReactNode } from 'react';
import { ignoreFailure } from '#source/client/controls/elements';
import { WindowMessage } from '#source/client/design-system/window-message';
import { retryQuestions } from '#source/client/questions/questions-flow';
import { questionsTexts } from '#source/client/texts/questions-texts';

export function RetryMessage({ text }: RetryMessageProps): ReactNode {
  return (
    <WindowMessage
      retry={{
        label: questionsTexts.retry,
        onPress: () => {
          retryQuestions().catch(ignoreFailure);
        },
      }}
      text={text}
    />
  );
}

type RetryMessageProps = { text: string };
