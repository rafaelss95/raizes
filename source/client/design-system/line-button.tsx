import type { ReactNode } from 'react';

export function LineButton(props: LineButtonProps): ReactNode {
  return (
    <button className="journal-person" onClick={props.onPress} type="button">
      {props.children}
    </button>
  );
}

type LineButtonProps = { children: ReactNode; onPress: () => void };
