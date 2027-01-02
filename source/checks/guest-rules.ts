import type { SiteFile } from '#source/checks/site-files';
import type { Family } from '#source/client/family/family-types';
import { GUEST_PAGE_PATH } from '#source/checks/site-rules';
import { livingPeople } from '#source/client/guest/private-texts';
import { GUEST_TEXTS_FILE } from '#source/infrastructure/access-rules';
import { isOpenToGuests } from '#source/infrastructure/guest-files';

const GUEST_MARK = 'data-access="guest"';
const familyFiles: ReadonlySet<string> = new Set([GUEST_PAGE_PATH, GUEST_TEXTS_FILE]);
const TEXT_FILE_PATTERN = /\.(?:css|html|json|m?[jt]s|map|svg|txt)$/u;

export function guestProblems(
  files: ReadonlyArray<SiteFile>,
  family: Family,
): ReadonlyArray<string> {
  const page = files.find(({ path }) => path === GUEST_PAGE_PATH);
  if (page?.content.includes(GUEST_MARK) !== true) {
    return [`${GUEST_PAGE_PATH} is not the page of the guests`];
  }
  const privateTexts = livingPeople(family.people).flatMap(({ birth = '', notes, shortBirth }) =>
    [birth, shortBirth, notes].flat().filter((text) => text.length > 0),
  );
  const names = family.people.flatMap(({ name }) => (name.includes(' ') ? [name] : []));
  const problems = lostTexts(files);
  for (const { content, path } of files) {
    const isPage = familyFiles.has(path);
    if (!TEXT_FILE_PATTERN.test(path) || (!isPage && !isOpenToGuests(`/${path}`))) {
      continue;
    }
    const hidden = [privateTexts, isPage ? [] : names].flat();
    if (hidden.some((text) => content.includes(text))) {
      problems.push(`${path} shows a guest what only the family may see`);
    }
  }
  return problems;
}

function lostTexts(files: ReadonlyArray<SiteFile>): string[] {
  return files.some(({ path }) => path === GUEST_TEXTS_FILE)
    ? []
    : [`${GUEST_TEXTS_FILE} is missing, so the guests would read no document`];
}
