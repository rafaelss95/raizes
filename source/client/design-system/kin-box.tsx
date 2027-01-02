import type { ReactNode } from 'react';
import '#source/client/design-system/kin-box.css';

const TWO_LINES_PATH = 'M0 2.5h24M0 7.5h24';

function KinBoxRoot(props: KinBoxProps): ReactNode {
  return (
    <div className="kin-box-space">
      <div className="kin-box" data-part="kin-box">
        <b className="kin-box-title">
          <svg aria-hidden="true" className="kin-box-sign" viewBox="0 0 24 10">
            <path d={TWO_LINES_PATH} />
          </svg>
          {props.title}
        </b>
        {props.children}
      </div>
    </div>
  );
}

function KinBoxSource(props: KinBoxSourceProps): ReactNode {
  return (
    <button className="kin-box-source" onClick={props.onPress} type="button">
      {props.children}
    </button>
  );
}

export const KinBox = { Root: KinBoxRoot, Source: KinBoxSource } as const;

type KinBoxProps = { children: ReactNode; title: string };

type KinBoxSourceProps = { children: string; onPress: () => void };
