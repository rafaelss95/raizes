import type { Zippable } from 'fflate';
import { zipSync } from 'fflate';
import type { FamilyDocument, Search } from '#source/client/family/family-types';
import type { RequestItem } from '#source/client/questions/request-plan';
import type { SharedPlace } from '#source/client/questions/shared-place';
import { SearchOutcome } from '#source/client/family/family-types';
import { normalizedText } from '#source/client/family/names';
import { areDeceased, documentsAbout, promptOf } from '#source/client/questions/agent-prompt';
import { joinedText, knownText, listText } from '#source/client/texts/agent-prompt-text';
import { withoutHealth } from '#source/client/texts/health-texts';
import {
  requestFileTexts,
  requestGuideText,
  requestItemTitle,
  searchText,
} from '#source/client/texts/request-texts';
import { MissingPictureError } from '#source/errors/missing-picture-error';

const INDENT = 2;
const NUMBER_LENGTH = 2;
const PICTURE_EXTENSION = '.webp';
const PICTURE_LIMIT = 2;
const SITE_START = 'https://';
const encoder = new TextEncoder();
const UNSAFE_PATTERN = /[^a-z0-9]+/gu;
const EDGE_PATTERN = /^-|-$/gu;

export async function requestZip(
  items: ReadonlyArray<RequestItem>,
  today: Date,
): Promise<Uint8Array<ArrayBuffer>> {
  const folders = items.map((item, index) => folderName(item, index));
  const files: Zippable = {
    [requestFileTexts.answers]: encoder.encode(answersTemplate(items)),
    [requestFileTexts.guide]: encoder.encode(
      requestGuideText({
        folders,
        places: sharedPlaces(items),
        titles: items.map(({ question }) => question.title),
        today,
      }),
    ),
  };
  for (const [index, item] of items.entries()) {
    const folder = folders[index] ?? '';
    const pictures = picturesOf(item);
    files[`${folder}/${requestFileTexts.item}`] = encoder.encode(itemText(item, index, pictures));
    for (const { bytes, name } of await Promise.all(pictures.map((each) => loadedPicture(each)))) {
      files[`${folder}/${name}`] = [bytes, { level: 0 }];
    }
  }
  return zipSync(files);
}

function answersTemplate(items: ReadonlyArray<RequestItem>): string {
  const entries = items.map(({ question }) => ({
    address: '',
    createdAt: '',
    outcome: SearchOutcome.EMPTY,
    personIds: [question.id],
    text: '',
  }));
  return `${JSON.stringify(entries, null, INDENT)}\n`;
}

function folderName({ question }: RequestItem, index: number): string {
  const number = String(index + 1).padStart(NUMBER_LENGTH, '0');
  return `${number}-${normalizedText(question.title).replaceAll(UNSAFE_PATTERN, '-').replaceAll(EDGE_PATTERN, '')}`;
}

function itemText(
  { clues, empties, question, reason }: RequestItem,
  index: number,
  pictures: ReadonlyArray<Picture>,
): string {
  return `${joinedText([
    requestItemTitle(index + 1, question.title, reason),
    listText(requestFileTexts.clues, searchTexts(clues)),
    listText(requestFileTexts.empties, searchTexts(empties)),
    knownText(promptOf(question)),
    listText(
      requestFileTexts.pictures,
      pictures.map(({ name }) => name),
    ),
  ])}\n`;
}

async function loadedPicture({ address, name }: Picture): Promise<LoadedPicture> {
  const response = await fetch(address);
  if (!response.ok) {
    throw new MissingPictureError(address);
  }
  return { bytes: new Uint8Array(await response.arrayBuffer()), name };
}

function picturesIn({ sheets, title }: FamilyDocument): ReadonlyArray<Picture> {
  const name = title.replaceAll('/', '-');
  return sheets.map(({ file }, index) => ({
    address: `/${file}`,
    name: `${index === 0 ? name : `${name} ${String(index + 1)}`}${PICTURE_EXTENSION}`,
  }));
}

function picturesOf({ question: { personId } }: RequestItem): ReadonlyArray<Picture> {
  return documentsAbout(personId)
    .flatMap((document) => (isOffline(document) ? picturesIn(document) : []))
    .slice(0, PICTURE_LIMIT);
}

function isOffline({ address, ownerIds, people }: FamilyDocument): boolean {
  return !address.startsWith(SITE_START) && areDeceased([ownerIds, people].flat());
}

function searchTexts(searches: ReadonlyArray<Search>): ReadonlyArray<string> {
  return searches.map((search) => searchText({ ...search, text: withoutHealth(search.text) }));
}

function sharedPlaces(items: ReadonlyArray<RequestItem>): ReadonlyArray<SharedPlace> {
  const numbers = new Map<string, Set<number>>();
  for (const [index, { question }] of items.entries()) {
    for (const { place } of question.routes) {
      if (place.length === 0) {
        continue;
      }
      numbers.set(place, (numbers.get(place) ?? new Set()).add(index + 1));
    }
  }
  return [...numbers].flatMap(([place, orders]) =>
    orders.size > 1 ? [{ orders: [...orders], place }] : [],
  );
}

type LoadedPicture = { bytes: Uint8Array; name: string };

type Picture = { address: string; name: string };
