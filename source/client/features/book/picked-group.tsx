import type { ReactNode } from 'react';
import type { BookItem, ItemGroup } from '#source/client/scenes/book/book-items';
import type { PickedPart } from '#source/client/scenes/book/book-types';
import { ChosenShare } from '#source/client/design-system/chosen-share';
import { Thumbnail } from '#source/client/design-system/media-card';
import { PickedList } from '#source/client/design-system/picked-list';
import { countText } from '#source/client/features/book/picker-texts';
import { documentPicture } from '#source/client/features/common/document-picture';
import { documentPageCount } from '#source/client/scenes/book/book-counts';
import { groupBoxText } from '#source/client/texts/book-picker-texts';
import { pageCountText } from '#source/client/texts/book-texts';

const THUMBNAIL_HEIGHT_IN_PIXELS = 44;

export function PickedGroup(props: PickedGroupProps): ReactNode {
  const { chosen, group, isOpen, onTurn, part } = props;
  const ids = group.items.map(({ id }) => id);
  return (
    <PickedList.Group
      boxLabel={groupBoxText(group.title)}
      detail={countText(part, ids, chosen)}
      isOpen={isOpen}
      name={group.title}
      onOpen={props.onOpen}
      onTurn={() => onTurn(ids)}
      share={shareOfIds(ids, chosen)}
    >
      {isOpen
        ? group.items.map((item) => (
            <PickedList.Item
              detail={itemDetail(item)}
              key={item.id}
              name={item.title}
              onTurn={() => onTurn([item.id])}
              picture={
                item.document == null ? null : (
                  <Thumbnail picture={documentPicture(item.document, THUMBNAIL_HEIGHT_IN_PIXELS)} />
                )
              }
              share={chosen.has(item.id) ? ChosenShare.ALL : ChosenShare.NONE}
            />
          ))
        : null}
    </PickedList.Group>
  );
}

function itemDetail({ document: familyDocument, id, note }: BookItem): string {
  const pages = familyDocument == null ? 0 : documentPageCount([id]);
  const notes = [note, pages === 0 ? '' : pageCountText(pages)];
  return notes.filter(({ length }) => length > 0).join(', ');
}

function shareOfIds(ids: ReadonlyArray<string>, chosen: ReadonlySet<string>): ChosenShare {
  const { length } = ids.filter((id) => chosen.has(id));
  if (length === ids.length) {
    return ChosenShare.ALL;
  }
  return length === 0 ? ChosenShare.NONE : ChosenShare.SOME;
}

type PickedGroupProps = {
  chosen: ReadonlySet<string>;
  group: ItemGroup;
  isOpen: boolean;
  onOpen: () => void;
  onTurn: (ids: ReadonlyArray<string>) => void;
  part: PickedPart;
};
