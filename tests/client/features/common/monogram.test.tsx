import { render, screen } from '@testing-library/react';
import { beforeEach, expect, test } from 'vitest';
import { viewState } from '#source/client/app/view-state';
import { AvatarSize } from '#source/client/design-system/avatar';
import { personOf, setFamily } from '#source/client/family/family-store';
import { initials } from '#source/client/family/names';
import { Monogram } from '#source/client/features/common/monogram';
import { setPhotos } from '#source/client/photos/person-photos';
import { familyWith } from '#tests/support/linked-family';

beforeEach(() => {
  setFamily(familyWith({}));
  viewState.rootId = 'child';
  setPhotos([{ personId: 'aunt', version: '2' }]);
});

test('draws the initials and the photo of a person', () => {
  render(<Monogram decoration="*" personId="aunt" size={AvatarSize.LARGE} />);
  expect(screen.getByTestId('avatar')).toHaveTextContent(`${initials(personOf('aunt').name)}*`);
  expect(screen.getByTestId('person-photo').style.backgroundImage).toContain('aunt?version=2');
});

test('draws other letters without the photo', () => {
  render(<Monogram letters="LR" personId="aunt" />);
  expect(screen.getByTestId('avatar')).toHaveTextContent('LR');
  expect(screen.queryByTestId('person-photo')).not.toBeInTheDocument();
});
