import { expect, test } from 'vitest';
import type { FamilyDocument } from '#source/client/family/family-types';
import type { DriveCopyResult } from '#source/drive-copy/drive-copy';
import type { DriveAccount } from '#tests/support/drive-account';
import { copyToDrive } from '#source/drive-copy/drive-copy';
import { DriveReceiver } from '#source/drive-copy/drive-receiver';
import { driveAccount } from '#tests/support/drive-account';
import { familyDocument, familyWithDocuments } from '#tests/support/drive-family';
import { tinyJpeg } from '#tests/support/tiny-jpeg';

const birth = familyDocument('birth', 'Nascimento de Ana');
const death = familyDocument('death', 'Óbito de Gil');

async function copied(
  account: DriveAccount,
  documents: ReadonlyArray<FamilyDocument>,
): Promise<DriveCopyResult> {
  const picture = new Uint8Array(await tinyJpeg().arrayBuffer());
  return copyToDrive(
    familyWithDocuments(documents),
    new DriveReceiver('https://receiver.test/exec', account.send),
    {
      jpeg: async () => {
        await Promise.resolve();
        return picture;
      },
      original: () => picture,
    },
    new Date('2026-12-30T12:00:00Z'),
  );
}

function names(account: DriveAccount): ReadonlyArray<string> {
  return account.files.map((file) => file.name).toSorted((one, other) => one.localeCompare(other));
}

test('fills a new folder with the files and the index', async () => {
  const account = driveAccount();
  await expect(copied(account, [birth, death])).resolves.toStrictEqual({
    documentCount: 2,
    leftCount: 0,
    sentCount: 2,
  });
  expect(names(account)).toStrictEqual([
    '00 Índice e origem dos documentos',
    '1900 Nascimento de Ana.pdf',
    '1900 Óbito de Gil.pdf',
    'Raízes (cópia do site)',
  ]);
  const folder = account.files.find((file) => file.appProperties.kind === 'folder');
  const [, ...others] = account.files.map((file) => file.parents);
  expect(folder).toBe(account.files.at(0));
  expect(others).toStrictEqual(others.map(() => [folder?.id]));
});

test('sends only what changed and keeps the link of a renamed file', async () => {
  const account = driveAccount();
  await copied(account, [birth, death]);
  const before = account.files.map((file) => file.id);
  const result = await copied(account, [{ ...birth, title: 'Nascimento de Ana Clara' }, death]);
  expect(result.sentCount).toBe(1);
  expect(account.files.map((file) => file.id)).toStrictEqual(before);
  expect(names(account)).toContain('1900 Nascimento de Ana Clara.pdf');
});

test('never deletes a file that left the site, and takes it out of the index', async () => {
  const account = driveAccount();
  await copied(account, [birth, death]);
  const result = await copied(account, [birth]);
  expect(result).toStrictEqual({ documentCount: 1, leftCount: 1, sentCount: 0 });
  expect(names(account)).toContain('1900 Óbito de Gil.pdf');
  const index = account.files.find((file) => file.appProperties.kind === 'index');
  expect(index?.blob).not.toContain('Óbito de Gil');
});
