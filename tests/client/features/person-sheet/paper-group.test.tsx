import { screen, within } from '@testing-library/react';
import { beforeEach, expect, test, vi } from 'vitest';
import type { DocumentOpening } from '#source/client/app/page-actions';
import type { Person } from '#source/client/family/family-types';
import { setAccessRole } from '#source/client/access/access-role';
import { registerPageActions } from '#source/client/app/page-actions';
import { viewState } from '#source/client/app/view-state';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { personOf, setFamily } from '#source/client/family/family-store';
import { Proof, RelationshipKind } from '#source/client/family/family-types';
import { originalBookText } from '#source/client/texts/documents-texts';
import { panelCopy } from '#source/client/texts/panel-texts';
import { AccessProfile } from '#source/infrastructure/access-profile';
import { showSheet } from '#tests/client/features/person-sheet/shown-sheet';
import { roleAs } from '#tests/support/access-role';
import { sampleDocument, sceneFamily } from '#tests/support/scene-family';

const openDocument = vi.fn<(id: string, opening?: DocumentOpening) => void>();
const marriage = {
  date: '02/03/1948',
  documentIds: ['book'],
  kind: RelationshipKind.SPOUSE,
  name: 'Zilda Lago',
} as const;

function provenGrandfather(): Person {
  return {
    ...personOf('grandfather'),
    birth: '02/03/1900 (livro 1)',
    relationships: [marriage],
    sources: ['Caderno', sampleDocument.title],
  };
}

beforeEach(() => {
  openDocument.mockClear();
  registerPageActions({ openDocument });
  setAccessRole(roleAs(AccessProfile.FAMILY));
  setFamily({ ...sceneFamily, documents: [sampleDocument] });
  setViewer(null);
  viewState.rootId = 'child';
});

test('gathers what proves each fact under the name of the fact', () => {
  showSheet(provenGrandfather());
  const [birth, wedding] = screen.getAllByTestId('fact-evidence');
  expect.assert(wedding instanceof HTMLElement);
  expect(birth).toHaveTextContent(`${panelCopy.birth}Livro 1`);
  within(wedding).getByRole('button', { hidden: true }).click();
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('book', { personId: 'grandfather' });
});

test('opens a document as the person of the sheet, and lists its title once', () => {
  showSheet(provenGrandfather());
  const card = screen.getByTestId('document');
  expect(card).toHaveTextContent(originalBookText('1900'));
  card.click();
  expect(openDocument).toHaveBeenCalledExactlyOnceWith('book', { personId: 'grandfather' });
  expect(screen.getAllByTestId('paper-source').map(({ textContent }) => textContent)).toStrictEqual(
    ['Caderno'],
  );
});

test('stays away without anything to show', () => {
  showSheet({
    ...personOf('child'),
    birth: '02/03/1900',
    isDeceased: true,
    proof: Proof.DOCUMENT,
    relationships: [],
  });
  expect(screen.queryByTestId('paper-group')).not.toBeInTheDocument();
});

test('shows the owner the locked card that another person sees', () => {
  setFamily({
    ...sceneFamily,
    documents: [{ ...sampleDocument, access: DocumentAccess.RESERVED }],
  });
  setViewer('child');
  setAccessRole(roleAs(AccessProfile.OWNER, true));
  viewState.rootId = 'aunt';
  showSheet('grandfather');
  const card = screen.getByTestId('document');
  expect(within(card).queryByRole('presentation')).not.toBeInTheDocument();
  expect(card).not.toHaveTextContent(sampleDocument.title);
});
