import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { FAMILY_FILE } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { searchesIn, searchProblems } from '#source/checks/search-rules';
import { familyOrNull } from '#source/client/family/family-file';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';

const FOLDER_POSITION = 2;
const INDENT = 2;
const FOLDER = process.argv.at(FOLDER_POSITION) ?? '';
const files = readdirSync(FOLDER, { encoding: 'utf8', recursive: true })
  .filter((file) => extname(file) === '.json')
  .toSorted();
const problems: string[] = [];
const searches: unknown[] = [];
for (const file of files) {
  const listed = searchesIn(readFileSync(join(FOLDER, file), 'utf8'));
  if (listed == null) {
    problems.push(`${file} is not a list of searches`);
  } else {
    searches.push(...listed);
  }
}
const TEXT = readFileSync(FAMILY_FILE, 'utf8');
const family = familyOrNull(TEXT);
const written = parsedJson(TEXT);
if (family == null || !isRecord(written)) {
  problems.push(`${FAMILY_FILE} is locked`);
} else {
  problems.push(...searchProblems(family, searches));
}
if (problems.length === 0 && isRecord(written)) {
  const text = JSON.stringify({ ...written, searches }, sortedKeys, INDENT);
  writeFileSync(FAMILY_FILE, `${text}\n`);
}
process.exitCode = reportProblems(problems);

function sortedKeys(_key: string, value: unknown): unknown {
  return isRecord(value) && !Array.isArray(value)
    ? Object.fromEntries(
        Object.keys(value)
          .toSorted()
          .map((key) => [key, value[key]]),
      )
    : value;
}
