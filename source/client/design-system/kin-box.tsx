import type { ReactNode } from 'react';
import '#source/client/design-system/kin-box.css';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

const TWO_LINES_PATH = 'M0 2.5h24M0 7.5h24';

function KinBoxRoot(props: KinBoxProps): ReactNode {
  return (
    <div className="kin-box-space">
      <div className="kin-box" data-part="kin-box">
        <Words className="kin-box-title" tag={WordsTag.NAME}>
          <svg aria-hidden="true" className="kin-box-sign" viewBox="0 0 24 10">
            <path d={TWO_LINES_PATH} />
          </svg>
          {props.title}
        </Words>
        {props.children}
      </div>
    </div>
  );
}

function KinBoxSource(props: KinBoxSourceProps): ReactNode {
  return (
    <Pressable className="kin-box-source" onPress={props.onPress}>
      {props.children}
    </Pressable>
  );
}

export const KinBox = { Root: KinBoxRoot, Source: KinBoxSource } as const;

type KinBoxProps = { children: ReactNode; title: string };

type KinBoxSourceProps = { children: string; onPress: () => void };
