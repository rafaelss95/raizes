import { beforeEach, expect, test } from 'vitest';
import { loadStartPerson, storeStartPerson } from '#source/client/app/start-person';
import { setViewer } from '#source/client/app/viewer';
import { archiveItems } from '#source/client/archive/archive-items';
import { nearSections } from '#source/client/archive/near-items';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { archiveTexts, nearestPapersText } from '#source/client/texts/archive-texts';
import { sampleDocument, sampleIndexRecord, sceneFamily } from '#tests/support/scene-family';

const documents = [
  { ...sampleDocument, id: 'old', ownerIds: ['grandfather'], title: 'Old', year: '1900' },
  { ...sampleDocument, id: 'aunt', ownerIds: ['aunt'], title: 'Aunt', year: '1910' },
  { ...sampleDocument, id: 'near', ownerIds: ['father'], title: 'Near', year: '1970' },
  {
    ...sampleDocument,
    access: DocumentAccess.LOCKED,
    id: 'locked',
    ownerIds: ['child'],
    title: 'Locked',
    year: '2001',
  },
];

function outline(): ReadonlyArray<string> {
  return nearSections(archiveItems()).flatMap(({ items, title }) =>
    [title, items.map(({ main }) => main.id)].flat(),
  );
}

beforeEach(() => {
  setFamily({ ...sceneFamily, documents });
  loadStartPerson('family.example.test');
});

test('puts the papers of the nearest ancestors first', () => {
  setViewer('child');
  expect(outline()).toStrictEqual([archiveTexts.nearest, 'near', 'old']);
});

test('leaves out a record that has no picture', () => {
  setViewer('child');
  setFamily({ ...sceneFamily, documents: [], indexRecords: [sampleIndexRecord] });
  expect(archiveItems()).toHaveLength(1);
  expect(outline()).toStrictEqual([]);
});

test('follows the person that a guest chose, by name', () => {
  storeStartPerson('child');
  expect(outline()).toStrictEqual([nearestPapersText('Ana Clara'), 'near', 'old']);
});

test('has nothing near for someone without papers', () => {
  setViewer('stepmother');
  expect(outline()).toStrictEqual([]);
});
