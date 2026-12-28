import { cpSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILT_FOLDER, PUBLIC_FOLDER } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { siteFiles } from '#source/checks/site-files';
import { PAGE_PATH, productionProblems, siteProblems } from '#source/checks/site-rules';
import { placeholderPage } from '#source/client/placeholder-page';

const HAS_FAMILY_PAGE = existsSync(join(PUBLIC_FOLDER, PAGE_PATH));

rmSync(BUILT_FOLDER, { force: true, recursive: true });
cpSync(PUBLIC_FOLDER, BUILT_FOLDER, { recursive: true });
if (!HAS_FAMILY_PAGE) {
  writeFileSync(join(BUILT_FOLDER, PAGE_PATH), placeholderPage());
}
const problems = [
  productionProblems(HAS_FAMILY_PAGE, process.env.WORKERS_CI_BRANCH ?? null),
  siteProblems(siteFiles(BUILT_FOLDER)),
].flat();
if (problems.length > 0) {
  rmSync(BUILT_FOLDER, { force: true, recursive: true });
}
process.exitCode = reportProblems(problems);
