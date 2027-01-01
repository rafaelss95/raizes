import { readFileSync, writeFileSync } from 'node:fs';
import { FAMILY_FILE } from '#scripts/site-folders';
import { reportProblems } from '#source/checks/report';
import { levelRecord } from '#source/family-file/level-record';
import { sortedJson } from '#source/family-file/sorted-json';
import { isRecord, parsedJson } from '#source/infrastructure/json-values';

const FILE_POSITION = 2;
const FILE = process.argv.at(FILE_POSITION) ?? FAMILY_FILE;
const TEXT = readFileSync(FILE, 'utf8');
const record = levelRecord(TEXT, new Date().toISOString());
const written = parsedJson(TEXT);
if (record != null && isRecord(written)) {
  writeFileSync(FILE, sortedJson({ ...written, ...record }));
}
process.exitCode = reportProblems(record == null ? [`${FILE} is locked`] : []);
