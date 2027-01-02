import type { ReactNode } from 'react';
import { useRef } from 'react';
import '#source/client/design-system/pick-list.css';
import { Words, WordsTag } from '#source/client/design-system/typography';
import { WindowBodyContext } from '#source/client/design-system/window-frame';

export enum PickListHeight {
  FILLING = 'filling',
  STEADY = 'steady',
}

const CHECK_MARK = '✓';

function PickListOption(props: PickListOptionProps): ReactNode {
  return (
    <button
      aria-current={props.isChosen ? 'true' : undefined}
      className="person-option"
      data-part="pick-list-option"
      onClick={props.onPress}
      type="button"
    >
      <span>
        {props.name}
        {props.detail.length === 0 ? null : (
          <Words className="person-option-role" tag={WordsTag.NOTE}>
            {props.detail}
          </Words>
        )}
      </span>
      <span aria-hidden="true" className="multiselect-check">
        {CHECK_MARK}
      </span>
    </button>
  );
}

function PickListRoot(props: PickListRootProps): ReactNode {
  const list = useRef<HTMLDivElement>(null);
  return (
    <WindowBodyContext value={list}>
      <div
        className="person-list pick-list"
        data-height={props.height}
        data-scroll-area=""
        ref={list}
      >
        {props.children}
      </div>
    </WindowBodyContext>
  );
}

function PickListRows(props: PickListProps): ReactNode {
  return <div className="person-rows">{props.children}</div>;
}

export const PickList = { Option: PickListOption, Root: PickListRoot, Rows: PickListRows } as const;

type PickListOptionProps = { detail: string; isChosen: boolean; name: string; onPress: () => void };

type PickListProps = { children: ReactNode };

type PickListRootProps = { children: ReactNode; height: PickListHeight };
