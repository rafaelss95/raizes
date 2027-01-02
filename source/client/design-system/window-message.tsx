import type { ReactNode } from 'react';
import { Button } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

export function WindowMessage(props: WindowMessageProps): ReactNode {
  return (
    <div className="sheet-message" data-part="message">
      <Words tag={WordsTag.PARAGRAPH}>{props.text}</Words>
      {props.retry == null ? null : (
        <Button onPress={() => props.retry?.onPress()} part="retry">
          {props.retry.label}
        </Button>
      )}
      {props.children}
    </div>
  );
}

type Retry = { label: string; onPress: () => void };

type WindowMessageProps = { children?: ReactNode; retry?: Retry | undefined; text: string };
