import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import '#source/client/design-system/notice-bar.css';

export function NoticeBar(props: NoticeBarProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  return (
    <div className="notice-bar" data-part="notice-bar">
      <output>{props.text}</output>
      <button className="button" onClick={() => props.onPress()} ref={button} type="button">
        {props.label}
      </button>
    </div>
  );
}

type NoticeBarProps = { label: string; onPress: () => void; text: string };
