import { readFileSync } from 'node:fs';
import { vi } from 'vitest';
import { valueAt } from '#source/infrastructure/json-values';

const QUERY_PATTERN = /key='(?<key>[^']+)' and value='(?<value>[^']+)'/u;
const RECEIVER_CODE = readFileSync('source/drive-copy/receiver.gs', 'utf8');
const RECEIVER_MODULE = `data:text/javascript,${encodeURIComponent(`${RECEIVER_CODE}\nexport { doPost };`)}`;

export function driveAccount(): DriveAccount {
  const files: DriveFile[] = [];
  return {
    files,
    send: async (_address, options): Promise<Response> => {
      vi.stubGlobal('ContentService', {
        MimeType: { JSON: 'json' },
        createTextOutput: (text: string): TextOutput => ({ setMimeType: (): string => text }),
      });
      vi.stubGlobal('Drive', { Files: driveFiles(files) });
      vi.stubGlobal('Utilities', {
        base64Decode: (text: string): string => Buffer.from(text, 'base64').toString('latin1'),
        newBlob: (content: string): string => content,
      });
      vi.spyOn(console, 'error').mockReturnValue();
      const receiver: unknown = await import(RECEIVER_MODULE);
      const doPost = valueAt(receiver, 'doPost');
      const event = { postData: { contents: options?.body } };
      const answer: unknown =
        typeof doPost === 'function' ? Reflect.apply(doPost, null, [event]) : '';
      return new Response(String(answer));
    },
  };
}

function driveFiles(files: DriveFile[]): DriveFiles {
  return {
    create: (description, blob = ''): DriveFile => {
      const file = { ...description, blob, id: `drive-${files.length + 1}` };
      files.push(file);
      return file;
    },
    list: (request): DrivePage => {
      const { key = '', value = '' } = QUERY_PATTERN.exec(request.q ?? '')?.groups ?? {};
      const found = files.filter((file) => file.appProperties[key] === value);
      const start = Number(request.pageToken ?? 0);
      const next = start + 1;
      return {
        files: found.slice(start, next),
        ...(next < found.length ? { nextPageToken: String(next) } : {}),
      };
    },
    update: (description, id, blob): DriveFile | null => {
      const file = files.find((candidate) => candidate.id === id);
      return file == null ? null : Object.assign(file, description, { blob });
    },
  };
}

export type DriveAccount = { files: ReadonlyArray<DriveFile>; send: typeof fetch };

type DriveFile = {
  appProperties: Readonly<Record<string, string>>;
  blob: string;
  id: string;
  mimeType: string;
  name: string;
  parents?: ReadonlyArray<string>;
};

type DriveFiles = {
  create: (description: DriveFile, blob?: string) => DriveFile;
  list: (request: Readonly<Record<string, string>>) => DrivePage;
  update: (description: DriveFile, id: string, blob: string) => DriveFile | null;
};

type DrivePage = { files: ReadonlyArray<DriveFile>; nextPageToken?: string };

type TextOutput = { setMimeType: () => string };
