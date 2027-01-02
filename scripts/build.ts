import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { build } from 'vite';
import { BUILT_FOLDER, FAMILY_FILE } from '#scripts/site-folders';
import { computedFieldProblems } from '#source/checks/computed-field-rules';
import { contrastProblems } from '#source/checks/contrast-rules';
import { curlyQuoteProblems } from '#source/checks/data-rules';
import { familyProblems } from '#source/checks/family-rules';
import { firstVisitProblems } from '#source/checks/first-visit-rules';
import { formatProblems } from '#source/checks/format-rules';
import { guestProblems } from '#source/checks/guest-rules';
import { levelProofProblems } from '#source/checks/level-proof-rules';
import { levelProblems } from '#source/checks/level-rules';
import { portraitProblems } from '#source/checks/portrait-rules';
import { reportProblems } from '#source/checks/report';
import { sameDataProblems } from '#source/checks/same-data-rules';
import { siteFiles } from '#source/checks/site-files';
import {
  PLACEHOLDER_ALLOWED,
  PLACEHOLDER_VARIABLE,
  placeholderProblems,
} from '#source/checks/site-rules';
import { familyFromFile } from '#source/family-file/computed-family';

const FAMILY_TEXT = existsSync(FAMILY_FILE) ? readFileSync(FAMILY_FILE, 'utf8') : '';
const family = familyFromFile(FAMILY_TEXT);

await build({ configFile: 'vite.config.ts' });
const builtFiles = siteFiles(BUILT_FOLDER);
const problems = [
  contrastProblems(builtFiles),
  curlyQuoteProblems(siteFiles(dirname(FAMILY_FILE))),
  placeholderProblems(family != null, process.env[PLACEHOLDER_VARIABLE] === PLACEHOLDER_ALLOWED),
  family == null
    ? []
    : [
        computedFieldProblems(FAMILY_TEXT),
        firstVisitProblems(builtFiles),
        guestProblems(builtFiles, family),
        familyProblems(family),
        portraitProblems(
          builtFiles.map(({ path }) => path),
          family,
        ),
        levelProblems(FAMILY_TEXT, family),
        levelProofProblems(FAMILY_TEXT, family),
        formatProblems(family),
        sameDataProblems(family),
      ].flat(),
].flat();
const EXIT_CODE = reportProblems(problems);
const siteCheck =
  family == null ? null : spawnSync('toolkit', ['built-assets'], { stdio: 'inherit' });
process.exitCode = siteCheck == null ? EXIT_CODE : Math.max(EXIT_CODE, siteCheck.status ?? 1);
if (process.exitCode > 0) {
  rmSync(BUILT_FOLDER, { force: true, recursive: true });
}
