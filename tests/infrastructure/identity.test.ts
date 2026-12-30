import { expect, test, vi } from 'vitest';
import { AccessKeysError } from '#source/errors/access-keys-error';
import { HttpStatus } from '#source/infrastructure/http-status';
import { keyFetcher, signedVisitor } from '#source/infrastructure/identity';
import { signingKeys, signToken } from '#tests/support/access-tokens';
import { memoryStore } from '#tests/support/memory-store';
import { environmentFor } from '#tests/support/worker-calls';

const AUDIENCE = 'raizes-audience';
const KEYS_ADDRESS = 'https://team.test/cdn-cgi/access/certs';
const SECOND_IN_MILLISECONDS = 1000;
const SIGNED_IN_SECOND = 1_790_000_000;
const TEAM_DOMAIN = 'https://team.test';
const TOKEN_LIFE_IN_SECONDS = 600;

test('reads the e-mail of a token signed by the team', async () => {
  const keys = await signingKeys();
  const fetched = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ keys: [keys.publicKey] }));
  const claims = {
    aud: [AUDIENCE],
    email: 'Relative@Example.test',
    exp: Date.now() / SECOND_IN_MILLISECONDS + TOKEN_LIFE_IN_SECONDS,
    iat: SIGNED_IN_SECOND,
    iss: TEAM_DOMAIN,
  };
  const token = await signToken(keys, { alg: 'RS256', kid: 'test-key' }, claims);
  const environment = {
    ...environmentFor(memoryStore(), ''),
    ACCESS_AUDIENCE: AUDIENCE,
    ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
    AUTHENTICATION_MODE: 'access',
  };
  const relative = {
    email: 'relative@example.test',
    signedInAt: SIGNED_IN_SECOND * SECOND_IN_MILLISECONDS,
  };
  const request = new Request('https://site.test/', {
    headers: { 'cf-access-jwt-assertion': token },
  });
  await expect(signedVisitor(environment, request)).resolves.toStrictEqual(relative);
  await expect(signedVisitor(environment, request)).resolves.toStrictEqual(relative);
  expect(fetched).toHaveBeenCalledOnce();
  fetched.mockRestore();
});

test('reads only identified keys from the team key set', async () => {
  const fetchKeys = keyFetcher(() =>
    Promise.resolve(Response.json({ keys: [{ kid: 'one', kty: 'RSA' }, { kty: 'RSA' }, null] })),
  );
  await expect(fetchKeys(KEYS_ADDRESS)).resolves.toStrictEqual([{ kid: 'one', kty: 'RSA' }]);
});

test('reports the keys as unavailable when they cannot be read', async () => {
  const answers = [
    Response.json({ keys: 'none' }),
    new Response('busy', { status: HttpStatus.OUT_OF_SERVICE }),
  ];
  for (const answer of answers) {
    await expect(keyFetcher(() => Promise.resolve(answer))(KEYS_ADDRESS)).rejects.toThrow(
      AccessKeysError,
    );
  }
});
