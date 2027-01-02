import { BUILT_FOLDER } from '#scripts/site-folders';
import { publishedSiteProblems } from '#source/checks/published-site';
import { reportProblems } from '#source/checks/report';
import { siteFiles } from '#source/checks/site-files';

const SCRIPT_ARGUMENT_COUNT = 2;
const DEFAULT_ADDRESS = 'https://raizes.espacocriativo.workers.dev';
const TRAILING_SLASH_PATTERN = /\/$/u;
const ADDRESS = (process.argv.slice(SCRIPT_ARGUMENT_COUNT).at(0) ?? DEFAULT_ADDRESS).replace(
  TRAILING_SLASH_PATTERN,
  '',
);

try {
  const problems = await publishedSiteProblems(ADDRESS, siteFiles(BUILT_FOLDER), fetch);
  if (problems.length === 0) {
    process.stdout.write(`${ADDRESS} is closed to a visitor without a sign-in\n`);
  }
  process.exitCode = reportProblems(problems);
} catch (error) {
  process.exitCode = reportProblems([`${ADDRESS} could not be checked: ${String(error)}`]);
}
