import type { JSONReport, JSONReportSuite, JSONReportTest } from '@playwright/test/reporter';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { ChangedPicture, ChangedReading } from '#tests/screens/screen-report';
import { changedLines } from '#tests/screens/changed-lines';
import { markedPicture } from '#tests/screens/marked-picture';
import { reportTexts } from '#tests/screens/report-texts';
import { screenReport } from '#tests/screens/screen-report';
import { PHONE_TAG } from '#tests/screens/screen-tags';

const FILM_TITLE_PATTERN = /^keeps the motion /u;
const SCREEN_TITLE_PATTERN = /^keeps the screen /u;
const EXPECTED_PATTERN = /-expected\.(?<kind>png|txt)$/u;
const { REPORT_FOLDER = 'screens-report', RUN_ADDRESS = '' } = process.env;
const PICTURES_ADDRESS = 'PICTURES_ADDRESS';
const REPORT_FILE = 'node_modules/.cache/screens/report.json';
const screenNames = new Map<string, string>(Object.entries(reportTexts.screens));
const report: unknown = JSON.parse(readFileSync(REPORT_FILE, 'utf8'));
if (!isReport(report)) {
  throw new TypeError('The report of Playwright has no suites.');
}
const tests = report.suites.flatMap((suite) => testsIn(suite));
const failures = tests.filter(({ test }) => test.status === 'unexpected');
const pictures: ChangedPicture[] = [];
const readings: ChangedReading[] = [];
const broken: string[] = [];
mkdirSync(REPORT_FOLDER, { recursive: true });
for (const { test, title } of failures) {
  const name = `${titleFor(title)}, ${screenNames.get(test.projectName) ?? test.projectName}`;
  const attachments = new Map(
    test.results.flatMap((result) =>
      result.attachments.map((attachment) => [attachment.name, attachment.path ?? ''] as const),
    ),
  );
  let changeCount = 0;
  for (const [attachmentName, before] of attachments) {
    const kind = EXPECTED_PATTERN.exec(attachmentName)?.groups?.kind;
    const after = attachments.get(attachmentName.replace('-expected.', '-actual.'));
    if (kind == null || after == null) {
      continue;
    }
    changeCount += 1;
    if (kind === 'txt') {
      const changes = changedLines(readFileSync(before, 'utf8'), readFileSync(after, 'utf8'));
      readings.push({ changes, name });
      continue;
    }
    const stem = `${test.projectName}-${attachmentName.replace(EXPECTED_PATTERN, '')}`;
    await sharp(before)
      .webp({ quality: 90 })
      .toFile(join(REPORT_FOLDER, `${stem}-before.webp`));
    writeFileSync(join(REPORT_FOLDER, `${stem}-after.webp`), await markedPicture(before, after));
    pictures.push({
      after: `${PICTURES_ADDRESS}/${stem}-after.webp`,
      before: `${PICTURES_ADDRESS}/${stem}-before.webp`,
      name,
    });
  }
  if (changeCount === 0) {
    broken.push(name);
  }
}
writeFileSync(
  join(REPORT_FOLDER, 'README.md'),
  screenReport({
    broken,
    pictures,
    readings,
    runAddress: RUN_ADDRESS,
    testCount: tests.filter(({ test }) => test.status !== 'skipped').length,
  }),
);

function isReport(value: unknown): value is JSONReport {
  return typeof value === 'object' && value != null && 'suites' in value;
}

function titleFor(title: string): string {
  return title
    .replace(SCREEN_TITLE_PATTERN, '')
    .replace(FILM_TITLE_PATTERN, `${reportTexts.film} `)
    .replace(PHONE_TAG, '')
    .trim();
}

function testsIn({ specs, suites = [] }: JSONReportSuite): ReadonlyArray<ReportedTest> {
  return [
    specs.flatMap((spec) => spec.tests.map((test) => ({ test, title: spec.title }))),
    suites.flatMap((suite) => testsIn(suite)),
  ].flat();
}

type ReportedTest = { test: JSONReportTest; title: string };
