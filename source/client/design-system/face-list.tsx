import type { ReactNode } from 'react';

export const FaceList = { Root, Row };

function Root(props: RootProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

function Row(props: RowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <button
        className="people-row suggestion-row"
        data-part="face-row"
        onClick={props.onPress}
        type="button"
      >
        {props.face}
        <span className="who">
          <b className="suggestion-title who-name" data-part="face-name">
            {props.name}
          </b>
          {props.role.length === 0 ? null : (
            <small className="suggestion-detail">{props.role}</small>
          )}
          <small className="suggestion-detail">{props.detail}</small>
        </span>
        {props.aside}
      </button>
    </li>
  );
}

type RootProps = { children: ReactNode };

type RowProps = {
  aside?: ReactNode;
  detail: ReactNode;
  face: ReactNode;
  name: string;
  onPress: () => void;
  role: string;
};
