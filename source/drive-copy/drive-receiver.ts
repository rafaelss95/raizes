import { DriveRefusedError } from '#source/errors/drive-refused-error';
import { isRecord, parsedJson, valueAt } from '#source/infrastructure/json-values';

export class DriveReceiver {
  readonly #address: string;
  readonly #send: typeof fetch;

  constructor(address: string, send: typeof fetch) {
    this.#address = address;
    this.#send = send;
  }

  async list(): Promise<ReadonlyMap<string, StoredFile>> {
    const files = valueAt(await this.#answer({ action: 'list' }), 'files');
    if (!isRecord(files)) {
      throw new DriveRefusedError('The Drive receiver answered without its list of files.');
    }
    const stored = new Map<string, StoredFile>();
    for (const [id, file] of Object.entries(files)) {
      stored.set(id, {
        digest: String(valueAt(file, 'digest')),
        driveId: String(valueAt(file, 'driveId')),
      });
    }
    return stored;
  }

  async saveFile(file: SentFile): Promise<string> {
    const { content, ...description } = file;
    const answer = await this.#answer({
      action: 'file',
      content: Buffer.from(content).toString('base64'),
      ...description,
    });
    return String(valueAt(answer, 'driveId'));
  }

  async saveIndex(name: string, html: string): Promise<void> {
    await this.#answer({ action: 'index', html, name });
  }

  async saveTree(name: string, content: string): Promise<void> {
    await this.#answer({ action: 'tree', content, name });
  }

  async #answer(request: Readonly<Record<string, string>>): Promise<unknown> {
    const response = await this.#send(this.#address, {
      body: JSON.stringify(request),
      headers: { 'content-type': 'application/json' },
      method: 'POST',
    });
    const answer = parsedJson(await response.text());
    if (valueAt(answer, 'isSaved') !== true) {
      throw new DriveRefusedError(
        `The Drive receiver refused the ${request.action} request with status ${response.status}. Its deployment may be older than receiver.gs.`,
      );
    }
    return answer;
  }
}

export type SentFile = { content: Uint8Array; digest: string; id: string; name: string };

export type StoredFile = { digest: string; driveId: string };
