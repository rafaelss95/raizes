import { beforeEach, expect, test } from 'vitest';
import { setViewer } from '#source/client/app/viewer';
import { DocumentAccess } from '#source/client/family/document-access';
import { setFamily } from '#source/client/family/family-store';
import { dossierChoices, DossierReach } from '#source/client/scenes/dossier/dossier-people';
import { deadDocument, livingDocument, reservedFamily } from '#tests/support/reserved-family';

function idsOf(personId: string, reach: DossierReach): ReadonlyArray<string> {
  const choice = dossierChoices(personId).find((each) => each.reach === reach);
  return (choice?.people ?? []).map(({ id }) => id);
}

beforeEach(() => {
  setFamily(reservedFamily);
  setViewer('child');
});

test('offers the person, the path to the visitor, and the ancestors', () => {
  expect(idsOf('grandfather', DossierReach.PERSON)).toStrictEqual(['grandfather']);
  expect(idsOf('grandfather', DossierReach.PATH)).toStrictEqual(['grandfather', 'father', 'child']);
  expect(idsOf('father', DossierReach.ANCESTORS)).toStrictEqual([
    'father',
    'grandfather',
    'grandmother',
  ]);
});

test('offers no path from the visitor and no ancestors of who has none', () => {
  expect(idsOf('child', DossierReach.PATH)).toStrictEqual([]);
  expect(idsOf('grandfather', DossierReach.ANCESTORS)).toStrictEqual([]);
});

test('leaves the locked documents out', () => {
  const documents = [{ ...livingDocument, access: DocumentAccess.LOCKED }, deadDocument];
  setFamily({ ...reservedFamily, documents });
  const found = dossierChoices('grandfather').flatMap((choice) => choice.documents);
  expect(new Set(found.map(({ id }) => id))).toStrictEqual(new Set(['dead']));
});
