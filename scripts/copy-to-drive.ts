import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { FAMILY_FILE, PUBLIC_FOLDER } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { familyOrNull } from '#source/client/family/family-file';
import { copyToDrive } from '#source/drive-copy/drive-copy';
import { driveCopyTexts } from '#source/drive-copy/drive-copy-texts';
import { DriveReceiver } from '#source/drive-copy/drive-receiver';
import { DriveRefusedError } from '#source/errors/drive-refused-error';

const TREE_FILE = 'data/tree.ged';
const RECEIVER_ADDRESS = process.env.DRIVE_COPY_ADDRESS ?? '';

function original(path: string): Buffer {
  return readFileSync(join(PUBLIC_FOLDER, path));
}

async function copyProblems(): Promise<ReadonlyArray<string>> {
  const family = familyOrNull(readFileSync(FAMILY_FILE, 'utf8'));
  if (family == null) {
    return ['The family file is missing or encrypted, so nothing went to Drive'];
  }
  const receiver = new DriveReceiver(RECEIVER_ADDRESS, fetch);
  try {
    const result = await copyToDrive(
      family,
      receiver,
      { jpeg: (path) => sharp(original(path)).jpeg({ quality: 90 }).toBuffer(), original },
      new Date(),
    );
    process.stdout.write(
      `Drive has ${result.documentCount} documents, ${result.sentCount} sent now, ${result.leftCount} no longer in the site\n`,
    );
    await receiver.saveTree(driveCopyTexts.treeFile, readFileSync(TREE_FILE, 'utf8'));
    return [];
  } catch (error) {
    return [
      error instanceof DriveRefusedError
        ? error.message
        : 'The copy to Drive failed. Run it on your machine to read the reason.',
    ];
  }
}

if (RECEIVER_ADDRESS.length === 0) {
  process.stdout.write('DRIVE_COPY_ADDRESS is not set, so nothing went to Drive\n');
} else {
  process.exitCode = reportProblems(await copyProblems());
}
