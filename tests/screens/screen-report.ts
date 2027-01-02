import { reportTexts } from '#tests/screens/report-texts';

const REPORT_MARK = '<!-- screens-report -->';
const LARGEST_TABLE = 40;
const PICTURE_WIDTH_IN_PIXELS = 320;

export function screenReport(report: ScreenReport): string {
  const { broken, pictures, readings, runAddress, testCount } = report;
  const shown = pictures.slice(0, LARGEST_TABLE);
  const hiddenCount = pictures.length - shown.length;
  const isSame = pictures.length + readings.length + broken.length === 0;
  const start = isSame ? `${reportTexts.same} ` : '';
  const summary = `${start}${reportTexts.tried(testCount)} [${reportTexts.run}](${runAddress})`;
  return [
    [REPORT_MARK, reportTexts.title, '', summary],
    pictures.length === 0 ? [] : ['', reportTexts.changed(pictures.length), ''],
    pictures.length === 0 ? [] : pictureTable(shown),
    hiddenCount === 0 ? [] : ['', reportTexts.hidden(hiddenCount)],
    readings.flatMap((reading) => readingLines(reading)),
    broken.length === 0 ? [] : ['', `**${reportTexts.broken}**`, ''],
    broken.map((name) => `- ${name}`),
    [''],
  ]
    .flat()
    .join('\n');
}

function picture(label: string, address: string): string {
  return `<a href="${address}"><img alt="${label}" src="${address}" width="${String(PICTURE_WIDTH_IN_PIXELS)}"></a>`;
}

function pictureTable(pictures: ReadonlyArray<ChangedPicture>): ReadonlyArray<string> {
  const { after, before, screen } = reportTexts;
  return [
    `| ${screen} | ${before} | ${after} |`,
    '| --- | --- | --- |',
    ...pictures.map(
      (changed) =>
        `| ${changed.name} | ${picture(before, changed.before)} | ${picture(after, changed.after)} |`,
    ),
  ];
}

function readingLines({ changes, name }: ChangedReading): ReadonlyArray<string> {
  return [
    ['', `<details><summary>${reportTexts.read}: ${name}</summary>`, '', '```diff'],
    changes,
    ['```', '', '</details>'],
  ].flat();
}

export type ChangedPicture = { after: string; before: string; name: string };

export type ChangedReading = { changes: ReadonlyArray<string>; name: string };

export type ScreenReport = {
  broken: ReadonlyArray<string>;
  pictures: ReadonlyArray<ChangedPicture>;
  readings: ReadonlyArray<ChangedReading>;
  runAddress: string;
  testCount: number;
};
