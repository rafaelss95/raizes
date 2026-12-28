import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { SiteFile } from '#source/checks/site-files';
import { PUBLIC_FOLDER } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { emDashProblems, plainPaths, secretFileProblems } from '#source/checks/repository-rules';
import { siteFiles } from '#source/checks/site-files';
import { PAGE_PATH, siteProblems } from '#source/checks/site-rules';
import { placeholderPage } from '#source/client/placeholder-page';

const TRACKED_PATHS = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
const ATTRIBUTES = execFileSync('git', ['check-attr', '-z', '--stdin', 'filter'], {
  encoding: 'utf8',
  input: TRACKED_PATHS,
});
const plainFiles: SiteFile[] = [];
for (const path of plainPaths(ATTRIBUTES)) {
  if (!existsSync(path)) {
    continue;
  }
  plainFiles.push({ content: readFileSync(path), path });
}
const publicFiles = siteFiles(PUBLIC_FOLDER);
const pageFiles = publicFiles.some(({ path }) => path === PAGE_PATH)
  ? publicFiles
  : [publicFiles, { content: Buffer.from(placeholderPage()), path: PAGE_PATH }].flat();

process.exitCode = reportProblems(
  [emDashProblems(plainFiles), secretFileProblems(plainFiles), siteProblems(pageFiles)].flat(),
);
