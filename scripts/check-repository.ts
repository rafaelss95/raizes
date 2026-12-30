import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { SiteFile } from '#source/checks/site-files';
import { PAGE_FILE, PUBLIC_FOLDER } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { emDashProblems, plainPaths, secretFileProblems } from '#source/checks/repository-rules';
import { siteFiles } from '#source/checks/site-files';
import { GUEST_PAGE_PATH, PAGE_PATH, siteProblems } from '#source/checks/site-rules';

const TRACKED_PATHS = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
const ATTRIBUTES = execFileSync('git', ['check-attr', '-z', '--stdin', 'filter'], {
  encoding: 'utf8',
  input: TRACKED_PATHS,
});
const page = readFileSync(PAGE_FILE);
const plainFiles: SiteFile[] = [];
for (const path of plainPaths(ATTRIBUTES)) {
  if (!existsSync(path)) {
    continue;
  }
  plainFiles.push({ content: readFileSync(path), path });
}
const pageFiles = [
  siteFiles(PUBLIC_FOLDER),
  { content: page, path: PAGE_PATH },
  { content: page, path: GUEST_PAGE_PATH },
].flat();

process.exitCode = reportProblems(
  [emDashProblems(plainFiles), secretFileProblems(plainFiles), siteProblems(pageFiles)].flat(),
);
