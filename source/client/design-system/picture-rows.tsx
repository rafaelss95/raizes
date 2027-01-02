import type { ReactNode } from 'react';
import '#source/client/design-system/picture-rows.css';

function PictureRow(props: PictureRowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <button
        className="picture-row suggestion-row"
        data-part="picture-row"
        onClick={props.onPress}
        type="button"
      >
        {props.picture}
        <span className="picture-row-text">
          <b className="suggestion-title who-name">{props.title}</b>
          {props.details.map((detail) => (
            <small className="suggestion-detail" key={detail}>
              {detail}
            </small>
          ))}
        </span>
        {props.aside}
      </button>
    </li>
  );
}

function PictureRowsRoot(props: PictureRowsProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

export const PictureRows = { Root: PictureRowsRoot, Row: PictureRow } as const;

type PictureRowProps = RowParts & RowText;

type PictureRowsProps = { children: ReactNode };

type RowParts = { aside: ReactNode; onPress: () => void; picture: ReactNode };

type RowText = { details: ReadonlyArray<string>; title: string };
