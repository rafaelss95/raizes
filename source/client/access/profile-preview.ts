import type { ProfilePreview } from '#source/client/access/access-role';
import { screenOf } from '#source/client/access/access-places';
import { setPreview } from '#source/client/access/access-role';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { viewState } from '#source/client/app/view-state';
import { showRole } from '#source/client/controls/shown-role';

export const shownPreview = new Store<ShownPreview | null>(null);

export function endPreview({ preview, rootId }: ShownPreview): void {
  shownPreview.change(null);
  show(null, rootId);
  pageAction('openAccess')(screenOf(preview.profile));
}

export function startPreview(preview: ProfilePreview): void {
  const { rootId } = viewState;
  show(preview, preview.personId ?? rootId);
  shownPreview.change({ preview, rootId });
}

function show(preview: ProfilePreview | null, rootId: string): void {
  setPreview(preview);
  pageAction('setRootPerson')(rootId);
  showRole();
}

type ShownPreview = { preview: ProfilePreview; rootId: string };
