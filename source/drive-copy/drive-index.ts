import type { DriveDocument } from '#source/drive-copy/drive-documents';
import { driveCopyTexts } from '#source/drive-copy/drive-copy-texts';

const WEB_ADDRESS_PATTERN = /^https?:\/\//u;
const dayFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Bahia',
});
const headings = [
  driveCopyTexts.documentHeading,
  driveCopyTexts.eventHeading,
  driveCopyTexts.dateHeading,
  driveCopyTexts.peopleHeading,
  driveCopyTexts.originHeading,
  driveCopyTexts.statusHeading,
] as const;

export function driveIndexHtml(
  documents: ReadonlyArray<DriveDocument>,
  driveIds: ReadonlyMap<string, string>,
  now: Date,
): string {
  const introduction = driveCopyTexts.introduction(documents.length, dayFormat.format(now));
  const headingCells = headings.map((heading) => `<th>${escapedHtml(heading)}</th>`).join('');
  const rows = documents.map((document) => indexRow(document, driveIds.get(document.id))).join('');
  return `<html><head><meta charset="utf-8"></head><body><h1>${escapedHtml(driveCopyTexts.title)}</h1><p>${escapedHtml(introduction)}</p><table border="1"><tr>${headingCells}</tr>${rows}</table></body></html>`;
}

function escapedHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function indexRow(document: DriveDocument, driveId: string | undefined): string {
  const name = escapedHtml(document.fileName);
  const cells = [
    driveId == null ? name : link(`https://drive.google.com/file/d/${driveId}/view`, name),
    escapedHtml(document.title),
    escapedHtml(document.year),
    escapedHtml(document.people.join('; ')),
    originHtml(document),
    document.isClue ? driveCopyTexts.clue : '',
  ];
  return `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`;
}

function link(address: string, html: string): string {
  return `<a href="${escapedHtml(address)}">${html}</a>`;
}

function originHtml(document: DriveDocument): string {
  const location = escapedHtml(document.location);
  return WEB_ADDRESS_PATTERN.test(document.address)
    ? `${location}. ${link(document.address, driveCopyTexts.seeOrigin)}`
    : location;
}
