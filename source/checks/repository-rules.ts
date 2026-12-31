import type { SiteFile } from '#source/checks/site-files';

const ATTRIBUTE_PART_COUNT = 3;
const CURLY_QUOTE_PATTERN = /[\u2018-\u201E]/u;
const EM_DASH_PATTERN = /\u2014/u;
const ENCRYPTED_FILTER = 'git-crypt';
const SECRET_FILE_PATTERN =
  /(?:^|\/)(?:\.dev\.vars|\.env(?:\..+)?|[^/]+\.(?:key|key\.b64|p12|pem|pfx))$/u;
const keyHeader = Buffer.from('\0GITCRYPTKEY', 'latin1');

export function curlyQuoteProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  return linesWith(files, CURLY_QUOTE_PATTERN, 'uses a curly quote, write a straight one');
}

export function emDashProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  return linesWith(files, EM_DASH_PATTERN, 'uses an em dash, write two sentences or a comma');
}

export function secretFileProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { content, path } of files) {
    if (SECRET_FILE_PATTERN.test(path)) {
      problems.push(`${path} looks like a key or an environment file, remove it from Git`);
    } else if (content.subarray(0, keyHeader.length).equals(keyHeader)) {
      problems.push(`${path} holds a git-crypt key, remove it from Git and make a new key`);
    }
  }
  return problems;
}

export function plainPaths(attributes: string): ReadonlyArray<string> {
  const parts = attributes.split('\0');
  const paths: string[] = [];
  for (let index = 0; index + ATTRIBUTE_PART_COUNT <= parts.length; index += ATTRIBUTE_PART_COUNT) {
    const [path = '', , filter] = parts.slice(index, index + ATTRIBUTE_PART_COUNT);
    if (filter === ENCRYPTED_FILTER) {
      continue;
    }
    paths.push(path);
  }
  return paths;
}

function linesWith(
  files: ReadonlyArray<SiteFile>,
  pattern: RegExp,
  problem: string,
): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { content, path } of files) {
    if (content.includes(0)) {
      continue;
    }
    for (const [index, line] of content.toString('utf8').split('\n').entries()) {
      if (!pattern.test(line)) {
        continue;
      }
      problems.push(`${path}:${String(index + 1)} ${problem}`);
    }
  }
  return problems;
}
