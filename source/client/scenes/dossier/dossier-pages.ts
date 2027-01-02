import type { Person } from '#source/client/family/family-types';
import type { PathLink } from '#source/client/family/proven-path';
import type { BookWriter } from '#source/client/scenes/book/book-writer';
import type { DossierChoice } from '#source/client/scenes/dossier/dossier-people';
import { personOf } from '#source/client/family/family-store';
import { linkDoubt } from '#source/client/family/link-doubt';
import { parentLevel, weakLevelBetween } from '#source/client/family/link-level';
import { pathStartId } from '#source/client/family/path-level';
import { byGender } from '#source/client/family/relatives';
import { writeLegend } from '#source/client/scenes/book/book-legend';
import { bookYears } from '#source/client/scenes/book/book-people';
import { textStyles } from '#source/client/scenes/book/book-types';
import { createdWriter } from '#source/client/scenes/book/book-writer';
import { writeDocument } from '#source/client/scenes/book/document-pages';
import { writePerson, writeText } from '#source/client/scenes/book/person-pages';
import { confidenceTexts } from '#source/client/texts/confidence-texts';
import {
  documentStepText,
  dossierCountText,
  dossierCreatedText,
  dossierTexts,
  dossierTitle,
} from '#source/client/texts/dossier-texts';

const DOCUMENTS_START = 0.1;
const SITE_LANGUAGE = 'pt-BR';
const gaps = { line: 4, link: 8, person: 12 };

export async function createdDossier(
  choice: DossierChoice,
  name: string,
  showProgress: ShowProgress,
): Promise<CreatedDossier> {
  const writer = await createdWriter();
  writeOpening(writer, choice, name);
  if (choice.links.length > 0) {
    writePath(writer, choice.links);
  }
  writePeople(writer, choice.people);
  const missingCount = await writeDocuments(writer, choice, showProgress);
  await showProgress(1, dossierTexts.sewing);
  return { bytes: await writer.finish(dossierTitle(name)), missingCount };
}

function linkText({ childId, parentId }: PathLink): string {
  const link = confidenceTexts.linkBetween(
    personOf(childId).name,
    byGender(childId, confidenceTexts.childOf),
    personOf(parentId).name,
  );
  const weakLevel = weakLevelBetween(parentId, childId);
  const level = weakLevel ?? parentLevel(parentId, childId);
  const reason = weakLevel == null ? null : (linkDoubt(personOf(childId))?.reason ?? null);
  return level == null
    ? link
    : `${link}. ${confidenceTexts.weakLink(confidenceTexts.levels[level], reason)}`;
}

async function writeDocuments(
  writer: BookWriter,
  { documents }: DossierChoice,
  showProgress: ShowProgress,
): Promise<number> {
  let missingCount = 0;
  for (const [index, familyDocument] of documents.entries()) {
    const share = DOCUMENTS_START + ((1 - DOCUMENTS_START) * index) / documents.length;
    await showProgress(share, documentStepText(index + 1, documents.length));
    const missing = await writeDocument(writer, familyDocument);
    missingCount += missing.length;
  }
  return missingCount;
}

function writeList(writer: BookWriter, title: string, texts: ReadonlyArray<string>): void {
  if (texts.length > 0) {
    writeText(writer, title, texts);
  }
}

function writeOpening(writer: BookWriter, choice: DossierChoice, name: string): void {
  const { documents, people, title } = choice;
  writer.startPage();
  writer.write(dossierTitle(name), textStyles.heading);
  writer.skip(gaps.line);
  writer.write(title, textStyles.body);
  writer.write(dossierCountText(people.length, documents.length), textStyles.body);
  const today = new Date().toLocaleDateString(SITE_LANGUAGE, { dateStyle: 'long' });
  writer.skip(gaps.line);
  writer.write(dossierCreatedText(today), textStyles.caption);
  writeLegend(writer);
  writeList(
    writer,
    dossierTexts.people,
    people.map((person) => withYears(person)),
  );
  writeList(
    writer,
    dossierTexts.documents,
    documents.map((each) => each.title),
  );
}

function writePath(writer: BookWriter, links: ReadonlyArray<PathLink>): void {
  writer.startPage();
  writer.write(dossierTexts.path, textStyles.heading);
  writer.skip(gaps.link);
  for (const link of links) {
    writer.write(linkText(link), textStyles.body);
    writer.skip(gaps.link);
  }
}

function writePeople(writer: BookWriter, people: ReadonlyArray<Person>): void {
  writer.startPage();
  for (const [index, person] of people.entries()) {
    if (index > 0) {
      writer.skip(gaps.person);
    }
    writePerson(writer, pathStartId(), person);
    const doubt = linkDoubt(person);
    if (doubt != null) {
      writeText(writer, confidenceTexts.heading, [confidenceTexts.doubtNote(doubt)]);
    }
  }
}

function withYears(person: Person): string {
  const years = bookYears(person);
  return years == null ? person.name : `${person.name} (${years})`;
}

export type CreatedDossier = { bytes: Uint8Array; missingCount: number };

export type ShowProgress = (share: number, text: string) => Promise<void>;
