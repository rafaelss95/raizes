import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { Person } from '#source/client/family/family-types';
import type { PhotoEditing } from '#source/client/features/photos/use-photo-editing';
import type { ScreenProps } from '#source/client/windows/window-screens';
import { loadRole } from '#source/client/access/access-client';
import { useFamily } from '#source/client/app/use-page-state';
import { useStore } from '#source/client/app/use-store';
import { ignoreFailure } from '#source/client/controls/elements';
import { noop } from '#source/client/design-system/noop';
import { WindowWidth } from '#source/client/design-system/window';
import { findPerson } from '#source/client/family/family-store';
import { PageWindow } from '#source/client/features/common/page-window';
import { PhotoCropping } from '#source/client/features/photos/photo-cropping';
import { PhotoFace } from '#source/client/features/photos/photo-face';
import { ChoiceFoot, CropFoot, RemovalFoot } from '#source/client/features/photos/photo-foot';
import { usePhotoEditing } from '#source/client/features/photos/use-photo-editing';
import { canChangePhoto, hasPicture, photoVersions } from '#source/client/photos/person-photos';
import { pageCopy } from '#source/client/texts/page-texts';

export function PhotoScreen({ onClose, value }: ScreenProps): ReactNode {
  useFamily();
  useStore(photoVersions);
  const isRoleKnown = useKnownRole(value);
  const person = findPerson(value);
  const isShown = person != null && (canChangePhoto(value) || hasPicture(value));
  const isRefused = !isShown && isRoleKnown;
  useEffect(() => {
    if (isRefused) {
      onClose();
    }
  }, [isRefused, onClose]);
  const editing = usePhotoEditing(value, onClose);
  return (
    <PageWindow
      foot={isShown ? footOf(person, editing) : null}
      title={pageCopy.photo}
      width={WindowWidth.SMALL}
    >
      {isShown ? <PhotoBody editing={editing} person={person} /> : null}
    </PageWindow>
  );
}

function footOf({ id }: Person, editing: PhotoEditing): ReactNode {
  if (editing.picture != null) {
    return <CropFoot onCancel={editing.handleLeave} onSave={editing.handleSave} />;
  }
  if (!canChangePhoto(id)) {
    return null;
  }
  return editing.isAskingRemoval ? (
    <RemovalFoot onCancel={editing.handleKeep} onRemove={editing.handleRemove} personId={id} />
  ) : (
    <ChoiceFoot onAskRemoval={editing.handleAskRemoval} personId={id} />
  );
}

function PhotoBody({ editing, person }: PhotoBodyProps): ReactNode {
  const { crop, handleCrop, picture, status } = editing;
  return picture == null || crop == null ? (
    <PhotoFace person={person} status={status} />
  ) : (
    <PhotoCropping crop={crop} onCrop={handleCrop} picture={picture} status={status} />
  );
}

function useKnownRole(personId: string): boolean {
  const [isKnown, setIsKnown] = useState(() => canChangePhoto(personId));
  useEffect(() => {
    if (isKnown) {
      return noop;
    }
    const reading = { isCurrent: true };
    const readRole = async (): Promise<void> => {
      await loadRole();
      if (reading.isCurrent) {
        setIsKnown(true);
      }
    };
    readRole().catch(ignoreFailure);
    return (): void => {
      reading.isCurrent = false;
    };
  }, [isKnown]);
  return isKnown;
}

type PhotoBodyProps = { editing: PhotoEditing; person: Person };
