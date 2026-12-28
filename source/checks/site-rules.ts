import type { SiteFile } from '#source/checks/site-files';

export const HEADERS_PATH = '_headers';
export const PAGE_PATH = 'index.html';
export const PLACEHOLDER_ALLOWED = 'allowed';
export const PLACEHOLDER_VARIABLE = 'PLACEHOLDER_PAGE';
const ROBOTS_PATH = 'robots.txt';
const encryptedHeader = Buffer.from('\0GITCRYPT\0', 'latin1');
const requiredTexts = [
  { path: HEADERS_PATH, text: 'X-Robots-Tag: noindex, nofollow' },
  { path: PAGE_PATH, text: '<meta name="robots" content="noindex, nofollow"' },
  { path: ROBOTS_PATH, text: 'Disallow: /' },
] as const;

export function isEncrypted(content: Buffer): boolean {
  return content.subarray(0, encryptedHeader.length).equals(encryptedHeader);
}

export function lockedFileProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { content, path } of files) {
    if (!isEncrypted(content)) {
      continue;
    }
    problems.push(`${path} is still encrypted, open it with the git-crypt key before the build`);
  }
  return problems;
}

export function placeholderProblems(
  hasFamilyPage: boolean,
  isPlaceholderAllowed: boolean,
): ReadonlyArray<string> {
  return hasFamilyPage || isPlaceholderAllowed
    ? []
    : [
        `${PAGE_PATH} does not exist, so the build would publish the placeholder page. Set ${PLACEHOLDER_VARIABLE}=${PLACEHOLDER_ALLOWED} only for a build that is never deployed`,
      ];
}

export function siteProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { path, text } of requiredTexts) {
    const file = files.find((candidate) => candidate.path === path);
    if (file == null) {
      problems.push(`${path} is missing`);
    } else if (!isEncrypted(file.content) && !file.content.toString('utf8').includes(text)) {
      problems.push(`${path} does not say "${text}", so search engines could list the site`);
    }
  }
  return problems;
}
