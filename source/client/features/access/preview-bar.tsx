import type { ReactNode } from 'react';
import { endPreview, shownPreview } from '#source/client/access/profile-preview';
import { showIn } from '#source/client/app/react-root';
import { useStore } from '#source/client/app/use-store';
import { NoticeBar } from '#source/client/design-system/notice-bar';
import { findPerson } from '#source/client/family/family-store';
import { elementOf } from '#source/client/page/dom';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import { previewText, profileTexts } from '#source/client/texts/profile-texts';

export function startPreviewBar(): void {
  showIn(elementOf('profile-preview', HTMLElement), <PreviewBar />);
}

function PreviewBar(): ReactNode {
  const shown = useStore(shownPreview);
  if (shown == null) {
    return null;
  }
  const { personId, profile } = shown.preview;
  return (
    <NoticeBar
      label={profileTexts.returnToProfile}
      onPress={() => endPreview(shown)}
      text={previewText(accessProfileTexts[profile], findPerson(personId)?.name ?? null)}
    />
  );
}
