// Temporary: moves files to the runner so that git-crypt encrypts them there.
// Prints only fixed messages, never file contents or keys.
import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  createPrivateKey,
  createPublicKey,
  diffieHellman,
  generateKeyPairSync,
  hkdfSync,
  randomBytes,
} from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const MAGIC = Buffer.from('RZBOX1');
const PKCS8_PREFIX = Buffer.from('302e020100300506032b656e04220420', 'hex');
const SPKI_PREFIX = Buffer.from('302a300506032b656e032100', 'hex');
const CONTEXT = 'raizes-transfer-v1';

function rawPublic(key) {
  const publicKey = key.type === 'public' ? key : createPublicKey(key);
  return publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
}

function publicFromRaw(raw) {
  return createPublicKey({ format: 'der', key: Buffer.concat([SPKI_PREFIX, raw]), type: 'spki' });
}

function runnerPrivate() {
  const secret = (process.env.GIT_CRYPT_KEY ?? '').trim();
  if (secret.length < 40) {
    throw new Error('no secret');
  }
  const seed = createHmac('sha256', secret).update(`${CONTEXT}-x25519`).digest();
  return createPrivateKey({
    format: 'der',
    key: Buffer.concat([PKCS8_PREFIX, seed]),
    type: 'pkcs8',
  });
}

function sharedKey(privateKey, publicKey, senderRaw, recipientRaw) {
  const shared = diffieHellman({ privateKey, publicKey });
  return Buffer.from(
    hkdfSync('sha256', shared, Buffer.concat([senderRaw, recipientRaw]), CONTEXT, 32),
  );
}

const [mode, first, second, third] = process.argv.slice(2);
try {
  if (mode === 'public') {
    process.stdout.write(`${rawPublic(runnerPrivate()).toString('base64')}\n`);
  } else if (mode === 'seal') {
    const recipientRaw = Buffer.from(first, 'base64');
    if (recipientRaw.length !== 32) {
      throw new Error('bad recipient');
    }
    const sender = generateKeyPairSync('x25519');
    const senderRaw = rawPublic(sender.publicKey);
    const key = sharedKey(sender.privateKey, publicFromRaw(recipientRaw), senderRaw, recipientRaw);
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, nonce);
    const body = Buffer.concat([cipher.update(readFileSync(second)), cipher.final()]);
    writeFileSync(third, Buffer.concat([MAGIC, senderRaw, nonce, cipher.getAuthTag(), body]));
  } else if (mode === 'open') {
    const box = readFileSync(first);
    if (!box.subarray(0, MAGIC.length).equals(MAGIC)) {
      throw new Error('bad box');
    }
    let at = MAGIC.length;
    const senderRaw = box.subarray(at, (at += 32));
    const nonce = box.subarray(at, (at += 12));
    const tag = box.subarray(at, (at += 16));
    const privateKey = runnerPrivate();
    const key = sharedKey(privateKey, publicFromRaw(senderRaw), senderRaw, rawPublic(privateKey));
    const decipher = createDecipheriv('aes-256-gcm', key, nonce);
    decipher.setAuthTag(tag);
    writeFileSync(second, Buffer.concat([decipher.update(box.subarray(at)), decipher.final()]), {
      mode: 0o600,
    });
  } else {
    throw new Error('bad mode');
  }
} catch {
  process.stderr.write(`box ${String(mode)} failed\n`);
  process.exitCode = 1;
}
