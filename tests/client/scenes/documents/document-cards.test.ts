import { beforeEach, expect, test, vi } from 'vitest';
import { setAccessRole } from '#source/client/access/access-role';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { setFamily } from '#source/client/family/family-store';
import { documentsOf } from '#source/client/scenes/documents/document-cards';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { roleAs } from '#tests/support/access-role';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

beforeEach(() => {
  vi.stubGlobal('location', new URL('https://example.com/'));
  setFamily(sceneFamily);
  setViewer(null);
  viewState.rootId = 'child';
  setAccessRole(roleAs(AccessProfile.FAMILY));
});

test('shows the documents of a person', () => {
  expect(documentsOf('grandfather')).toStrictEqual([sampleDocument]);
  expect(documentsOf('child')).toStrictEqual([]);
});
