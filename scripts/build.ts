import { cpSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILT_FOLDER, PUBLIC_FOLDER } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { siteFiles } from '#source/checks/site-files';
import {
  lockedFileProblems,
  PAGE_PATH,
  PLACEHOLDER_ALLOWED,
  PLACEHOLDER_VARIABLE,
  placeholderProblems,
  siteProblems,
} from '#source/checks/site-rules';
import { placeholderPage } from '#source/client/placeholder-page';

const HAS_FAMILY_PAGE = existsSync(join(PUBLIC_FOLDER, PAGE_PATH));

rmSync(BUILT_FOLDER, { force: true, recursive: true });
cpSync(PUBLIC_FOLDER, BUILT_FOLDER, { recursive: true });
if (!HAS_FAMILY_PAGE) {
  writeFileSync(join(BUILT_FOLDER, PAGE_PATH), placeholderPage());
}
const builtFiles = siteFiles(BUILT_FOLDER);
const problems = [
  placeholderProblems(HAS_FAMILY_PAGE, process.env[PLACEHOLDER_VARIABLE] === PLACEHOLDER_ALLOWED),
  lockedFileProblems(builtFiles),
  siteProblems(builtFiles),
].flat();
if (problems.length > 0) {
  rmSync(BUILT_FOLDER, { force: true, recursive: true });
}
process.exitCode = reportProblems(problems);
