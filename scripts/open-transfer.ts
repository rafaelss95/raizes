import {
  createDecipheriv,
  createHmac,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
  hkdfSync,
} from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const CONTEXT = 'raizes-transfer-v1';
const KEY_LENGTH = 32;
const SCRIPT_ARGUMENT_COUNT = 2;
const lengths = { magic: 6, nonce: 12, tag: 16 };
const prefixes = {
  private: '302e020100300506032b656e04220420',
  public: '302a300506032b656e032100',
};
const [boxFile = '', openedFile = ''] = process.argv.slice(SCRIPT_ARGUMENT_COUNT);
const box = readFileSync(boxFile);
const SENDER_END = lengths.magic + KEY_LENGTH;
const NONCE_END = SENDER_END + lengths.nonce;
const TAG_END = NONCE_END + lengths.tag;
const sender = box.subarray(lengths.magic, SENDER_END);
const seed = createHmac('sha256', (process.env.GIT_CRYPT_KEY ?? '').trim())
  .update(`${CONTEXT}-x25519`)
  .digest();
const privateKey = createPrivateKey({
  format: 'der',
  key: Buffer.concat([Buffer.from(prefixes.private, 'hex'), seed]),
  type: 'pkcs8',
});
const publicKey = createPublicKey({
  format: 'der',
  key: Buffer.concat([Buffer.from(prefixes.public, 'hex'), sender]),
  type: 'spki',
});
const recipient = createPublicKey(privateKey)
  .export({ format: 'der', type: 'spki' })
  .subarray(-KEY_LENGTH);
const shared = diffieHellman({ privateKey, publicKey });
const key = hkdfSync('sha256', shared, Buffer.concat([sender, recipient]), CONTEXT, KEY_LENGTH);
const decipher = createDecipheriv(
  'aes-256-gcm',
  Buffer.from(key),
  box.subarray(SENDER_END, NONCE_END),
);
decipher.setAuthTag(box.subarray(NONCE_END, TAG_END));
const opened = Buffer.concat([decipher.update(box.subarray(TAG_END)), decipher.final()]);
writeFileSync(openedFile, opened, { mode: 0o600 });
