import type { ReactNode } from 'react';
import { RowList, RowLook } from '#source/client/design-system/row-list';
import { Words, WordsTag } from '#source/client/design-system/typography';

export const FaceList = { Root: RowList.Root, Row };

function Row(props: RowProps): ReactNode {
  return (
    <RowList.Row
      end={props.aside}
      look={RowLook.FACE}
      mark={props.face}
      onPress={props.onPress}
      part="face-row"
    >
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
    </RowList.Row>
  );
}

type RowProps = {
  aside?: ReactNode;
  detail: ReactNode;
  face: ReactNode;
  name: string;
  onPress: () => void;
  role: string;
};
