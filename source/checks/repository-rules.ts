import type { SiteFile } from '#source/checks/site-files';

const EM_DASH_CODE_POINT = 0x20_14;
const EM_DASH = String.fromCodePoint(EM_DASH_CODE_POINT);
const SECRET_FILE_PATTERN =
  /(?:^|\/)(?:\.dev\.vars|\.env(?:\..+)?|[^/]+\.(?:key|key\.b64|p12|pem|pfx))$/u;
const keyHeader = Buffer.from('\0GITCRYPTKEY', 'latin1');

export function emDashProblems(files: ReadonlyArray<SiteFile>): ReadonlyArray<string> {
  const problems: string[] = [];
  for (const { content, path } of files) {
    if (content.includes(0)) {
      continue;
    }
    for (const [index, line] of content.toString('utf8').split('\n').entries()) {
      if (!line.includes(EM_DASH)) {
        continue;
      }
      problems.push(`${path}:${String(index + 1)} uses an em dash, write two sentences or a comma`);
    }
  }
  return problems;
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
