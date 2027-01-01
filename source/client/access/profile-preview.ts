import type { ProfilePreview } from '#source/client/access/access-role';
import { screenOf } from '#source/client/access/access-profiles';
import { setPreview } from '#source/client/access/access-role';
import { pageAction } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { showRole } from '#source/client/controls/shown-role';
import { findPerson } from '#source/client/family/family-store';
import { accessProfileTexts } from '#source/client/texts/access-role-texts';
import { previewText, profileTexts } from '#source/client/texts/profile-texts';

export function startPreview(preview: ProfilePreview): void {
  const { rootId } = viewState;
  const { personId, profile } = preview;
  show(preview, personId ?? rootId);
  const bar = document.createElement('div');
  const label = document.createElement('p');
  const button = document.createElement('button');
  bar.className = 'preview-bar';
  bar.dataset.part = 'preview-bar';
  label.textContent = previewText(accessProfileTexts[profile], findPerson(personId)?.name ?? null);
  label.setAttribute('role', 'status');
  button.className = 'button';
  button.textContent = profileTexts.returnToProfile;
  button.type = 'button';
  button.addEventListener('click', () => {
    bar.remove();
    show(null, rootId);
    pageAction('openAccess')(screenOf(profile));
  });
  bar.append(label, button);
  document.body.append(bar);
  button.focus();
}

function show(preview: ProfilePreview | null, rootId: string): void {
  setPreview(preview);
  pageAction('setRootPerson')(rootId);
  showRole();
}
