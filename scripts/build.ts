import { existsSync, readFileSync, rmSync } from 'node:fs';
import { build } from 'vite';
import { BUILT_FOLDER, FAMILY_FILE } from '#scripts/site-folders';
import { familyProblems } from '#source/checks/family-rules';
import { guestProblems } from '#source/checks/guest-rules';
import { reportProblems } from '#source/checks/report';
import { siteFiles } from '#source/checks/site-files';
import {
  lockedFileProblems,
  PLACEHOLDER_ALLOWED,
  PLACEHOLDER_VARIABLE,
  placeholderProblems,
  siteProblems,
} from '#source/checks/site-rules';
import { familyOrNull } from '#source/client/family/family-file';

const family = existsSync(FAMILY_FILE) ? familyOrNull(readFileSync(FAMILY_FILE, 'utf8')) : null;

await build({ configFile: 'vite.config.ts' });
const builtFiles = siteFiles(BUILT_FOLDER);
const problems = [
  placeholderProblems(family != null, process.env[PLACEHOLDER_VARIABLE] === PLACEHOLDER_ALLOWED),
  lockedFileProblems(builtFiles),
  siteProblems(builtFiles),
  family == null ? [] : [guestProblems(builtFiles, family), familyProblems(family)].flat(),
].flat();
if (problems.length > 0) {
  rmSync(BUILT_FOLDER, { force: true, recursive: true });
}
process.exitCode = reportProblems(problems);
