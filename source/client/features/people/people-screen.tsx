import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { pageAction } from '#source/client/app/page-actions';
import { useStore } from '#source/client/app/use-store';
import { currentViewerId } from '#source/client/app/viewer';
import { EmptyPicture, EmptyState } from '#source/client/design-system/empty-state';
import { FileInvitation } from '#source/client/design-system/file-invitation';
import { GrowingList } from '#source/client/design-system/growing-list';
import { PeopleIcon } from '#source/client/design-system/icon';
import { ResultBar } from '#source/client/design-system/result-bar';
import { SearchField } from '#source/client/design-system/search-field';
import { WindowHeight, WindowTop } from '#source/client/design-system/window';
import { WindowOpener } from '#source/client/design-system/window-opener';
import { FamilyMonogram } from '#source/client/features/common/family-monogram';
import { FilterFields } from '#source/client/features/common/filter-fields';
import { PageWindow } from '#source/client/features/common/page-window';
import { peopleRows } from '#source/client/features/people/people-rows';
import { peopleMatching } from '#source/client/people/people-filter';
import {
  clearPeople,
  hasWholeList,
  peopleOpening,
  searchPeople,
} from '#source/client/people/people-opening';
import { hasPhoto, isOwnPhoto } from '#source/client/photos/person-photos';
import { pageCopy } from '#source/client/texts/page-texts';
import { peopleCountText, peopleTexts } from '#source/client/texts/people-texts';
import { photoTexts } from '#source/client/texts/photo-texts';

export function PeopleScreen({ onClose, value }: ScreenProps): ReactNode {
  const opening = useStore(peopleOpening);
  const { fields, filter, openingNumber, searchText } = opening;
  const people = useMemo(() => peopleMatching(filter, searchText.trim()), [filter, searchText]);
  const sections = useMemo(() => peopleRows(people, currentViewerId()), [people]);
  const isWhole = hasWholeList(opening);
  const listKey = `${String(openingNumber)} ${value} ${searchText}`;
  return (
    <PageWindow
      height={WindowHeight.STEADY}
      listKey={listKey}
      title={pageCopy.people}
      top={
        <>
          <WindowOpener icon={PeopleIcon} onPress={() => pageAction('openKinship')(null)}>
            {pageCopy.kinshipOpener}
          </WindowOpener>
          <SearchField label={pageCopy.peopleSearch} onChange={searchPeople} value={searchText} />
          <FilterFields fields={fields} key={openingNumber} />
          <ResultBar
            clear={isWhole ? null : { label: pageCopy.mapClear, onPress: clearPeople }}
            count={peopleCountText(people.length)}
          />
        </>
      }
      topLook={WindowTop.TOOLS}
    >
      {isWhole ? <PhotoInvitation onLeave={onClose} /> : null}
      {people.length === 0 ? (
        <EmptyState
          hint={peopleTexts.emptyHint}
          picture={EmptyPicture.LENS}
          title={peopleTexts.empty}
        />
      ) : (
        <GrowingList key={listKey} sections={sections} />
      )}
    </PageWindow>
  );
}

function PhotoInvitation({ onLeave }: PhotoInvitationProps): ReactNode {
  const id = currentViewerId();
  return id == null || !isOwnPhoto(id) || hasPhoto(id) ? null : (
    <FileInvitation
      accept="image/*"
      face={<FamilyMonogram personId={id} />}
      hint={photoTexts.inviteHint}
      onChoose={(file) => {
        onLeave();
        pageAction('changePhoto')(id, file);
      }}
      title={photoTexts.inviteTitle}
    />
  );
}

type PhotoInvitationProps = { onLeave: () => void };
