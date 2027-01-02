import type { ReactNode } from 'react';
import { Pressable } from '#source/client/design-system/button';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const FaceList = { Root, Row };

function Root(props: RootProps): ReactNode {
  return <ul className="suggestion-rows">{props.children}</ul>;
}

function Row(props: RowProps): ReactNode {
  return (
    <li className="suggestion-item">
      <Pressable className="people-row suggestion-row" onPress={props.onPress} part="face-row">
        {props.face}
        <span className="who">
          <Words className="suggestion-title who-name" part="face-name" tag={WordsTag.NAME}>
            {props.name}
          </Words>
          {props.role.length === 0 ? null : (
            <Words className="suggestion-detail" tag={WordsTag.NOTE}>
              {props.role}
            </Words>
          )}
          <Words className="suggestion-detail" tag={WordsTag.NOTE}>
            {props.detail}
          </Words>
        </span>
        {props.aside}
      </Pressable>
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
