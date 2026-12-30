import { beforeEach, expect, test, vi } from 'vitest';
import type { MailMessage } from '#source/infrastructure/email-news/mail-message';
import { MailRefusedError } from '#source/errors/mail-refused-error';
import { sendMail } from '#source/infrastructure/email-news/send-mail';
import { valueAt } from '#source/infrastructure/json-values';
import { mailServer, restartMailServer } from '#tests/support/mail-server';

const REPEAT_COUNT = 78;
const MAXIMUM_LINE_LENGTH = 200;
const WAIT_IN_MILLISECONDS = 20_000;
const message: MailMessage = {
  html: `<p>${'Árvore '.repeat(REPEAT_COUNT)}</p>`,
  recipient: 'relative@example.test',
  sender: 'tree@example.test',
  senderName: 'Raízes',
  stopAddress: 'https://tree.example.test/?notifications',
  subject: 'Árvore',
  text: 'Árvore',
};

beforeEach(() => {
  restartMailServer();
});

test('signs in without the spaces of the password and sends one letter', async () => {
  await sendMail(message, 'abcd efgh');
  const signIn = Buffer.from('\0tree@example.test\0abcdefgh').toString('base64');
  expect(mailServer.lines).toStrictEqual([
    'EHLO example.test',
    `AUTH PLAIN ${signIn}`,
    'MAIL FROM:<tree@example.test>',
    'RCPT TO:<relative@example.test>',
    'DATA',
  ]);
  const [letter = ''] = mailServer.letters;
  expect(letter).toContain(`Subject: =?UTF-8?B?${Buffer.from('Árvore').toString('base64')}?=\r\n`);
  expect(letter).toContain('List-Unsubscribe: <https://tree.example.test/?notifications>\r\n');
  expect(Math.max(...letter.split('\r\n').map(({ length }) => length))).toBeLessThan(
    MAXIMUM_LINE_LENGTH,
  );
});

test('stops at a refusal, before the letter', async () => {
  mailServer.failure = 'AUTH';
  await expect(sendMail(message, 'wrong')).rejects.toBeInstanceOf(MailRefusedError);
  expect(mailServer.letters).toStrictEqual([]);
});

test('gives up on a server that does not answer', async () => {
  vi.useFakeTimers();
  mailServer.greeting = '';
  const [result] = await Promise.allSettled([
    sendMail(message, 'abcd'),
    vi.advanceTimersByTimeAsync(WAIT_IN_MILLISECONDS),
  ]);
  const failure: unknown = valueAt(result, 'reason');
  expect(failure).toBeInstanceOf(MailRefusedError);
  vi.useRealTimers();
});
