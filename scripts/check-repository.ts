import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import type { SiteFile } from '#source/checks/site-files';
import { GUEST_PAGE_FILE, PAGE_FILE, PUBLIC_FOLDER } from '#scripts/site-folders';
import { iconProblems } from '#source/checks/icon-rules';
import { reportProblems } from '#source/checks/report';
import {
  curlyQuoteProblems,
  emDashProblems,
  plainPaths,
  secretFileProblems,
} from '#source/checks/repository-rules';
import { siteFiles } from '#source/checks/site-files';
import { GUEST_PAGE_PATH, PAGE_PATH, siteProblems } from '#source/checks/site-rules';

const CLIENT_FOLDER = 'source/client/';
const MARKUP_PATTERN = /\.(?:html|ts)$/u;
const STYLE_EXTENSION = '.css';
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
const clientFiles = plainFiles.filter(({ path }) => path.startsWith(CLIENT_FOLDER));
const markupFiles = clientFiles.filter(({ path }) => MARKUP_PATTERN.test(path));
const styleFiles = clientFiles.filter(({ path }) => path.endsWith(STYLE_EXTENSION));
const pageFiles = [
  siteFiles(PUBLIC_FOLDER),
  { content: readFileSync(PAGE_FILE), path: PAGE_PATH },
  { content: readFileSync(GUEST_PAGE_FILE), path: GUEST_PAGE_PATH },
].flat();

process.exitCode = reportProblems(
  [
    curlyQuoteProblems(plainFiles),
    emDashProblems(plainFiles),
    iconProblems(markupFiles, styleFiles),
    secretFileProblems(plainFiles),
    siteProblems(pageFiles),
  ].flat(),
);
