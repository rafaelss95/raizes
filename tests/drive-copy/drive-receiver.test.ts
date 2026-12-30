import { expect, test } from 'vitest';
import { DriveReceiver } from '#source/drive-copy/drive-receiver';
import { DriveRefusedError } from '#source/errors/drive-refused-error';
import { driveAccount } from '#tests/support/drive-account';

const ADDRESS = 'https://receiver.test/exec';

function receiverAnswering(text: string): DriveReceiver {
  return new DriveReceiver(ADDRESS, async () => {
    await Promise.resolve();
    return new Response(text);
  });
}

test('refuses an answer that is not from the receiver, without its text', async () => {
  await expect(receiverAnswering('<html>Ana</html>').list()).rejects.toThrow(DriveRefusedError);
});

test('refuses a list without files', async () => {
  await expect(receiverAnswering('{"isSaved":true}').list()).rejects.toThrow(DriveRefusedError);
});

test('refuses a document whose id could change the search', async () => {
  const receiver = new DriveReceiver(ADDRESS, driveAccount().send);
  await expect(
    receiver.saveFile({ content: new Uint8Array(), digest: '1', id: "a' or 'b", name: 'a.pdf' }),
  ).rejects.toThrow(DriveRefusedError);
});

test('keeps one file of the tree and writes it again', async () => {
  const account = driveAccount();
  const receiver = new DriveReceiver(ADDRESS, account.send);
  await receiver.saveTree('tree.ged', '0 HEAD');
  await receiver.saveTree('tree.ged', '0 TRLR');
  const trees = account.files.filter((file) => file.appProperties.kind === 'tree');
  expect(trees.map(({ blob, name }) => [name, blob])).toStrictEqual([['tree.ged', '0 TRLR']]);
});
