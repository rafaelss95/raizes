import type { ReactNode } from 'react';
import { ignoreFailure } from '#source/client/controls/elements';
import { WaitingArea } from '#source/client/design-system/loading';
import { WindowMessage } from '#source/client/design-system/window-message';
import { loadingTexts } from '#source/client/texts/loading-texts';

export function AnswerArea<T>(props: AnswerAreaProps<T>): ReactNode {
  const { answer, children, failure, onRetry, waitingText } = props;
  if (failure != null) {
    return <RetryMessage onRetry={onRetry} text={failure} />;
  }
  return answer == null ? <WaitingArea text={waitingText} /> : children(answer);
}

export function RetryMessage({ onRetry, text }: RetryMessageProps): ReactNode {
  const retry = async (): Promise<void> => {
    await onRetry();
  };
  return (
    <WindowMessage
      retry={{
        label: loadingTexts.tryAgain,
        onPress: () => {
          retry().catch(ignoreFailure);
        },
      }}
      text={text}
    />
  );
}

type AnswerAreaProps<T> = {
  answer: T | null | undefined;
  children: (answer: T) => ReactNode;
  failure: string | null | undefined;
  onRetry: Retry;
  waitingText: string;
};

type Retry = () => Promise<void> | void;

type RetryMessageProps = { onRetry: Retry; text: string };
