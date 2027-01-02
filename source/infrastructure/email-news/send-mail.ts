import { connect } from 'cloudflare:sockets';
import type { MailMessage } from '#source/infrastructure/email-news/mail-message';
import { MailRefusedError } from '#source/errors/mail-refused-error';
import { base64Text, mailText } from '#source/infrastructure/email-news/mail-message';

enum MailReply {
  ACCEPTED = '250',
  READY = '220',
  SEND_CONTENT = '354',
  SIGNED_IN = '235',
}

const LINE_BREAK = '\r\n';
const REPLY_PATTERN = /^(?<code>\d{3})(?: .*)?\r?\n/mu;
const SPACE_PATTERN = /\s/gu;
const WAIT_IN_MILLISECONDS = 20_000;
const mailServer = { hostname: 'smtp.gmail.com', port: 465 };

export async function sendMail(message: MailMessage, password: string): Promise<void> {
  const socket = connect(mailServer, { secureTransport: 'on' });
  const timer = setTimeout(() => {
    socket.close().catch(() => null);
  }, WAIT_IN_MILLISECONDS);
  try {
    await talk(socket, message, password);
  } finally {
    clearTimeout(timer);
    socket.close().catch(() => null);
  }
}

async function talk(
  { readable, writable }: MailStreams,
  message: MailMessage,
  password: string,
): Promise<void> {
  const reader = readable.getReader();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  const { recipient, sender } = message;
  const steps = [
    { reply: MailReply.ACCEPTED, text: `EHLO ${sender.split('@').at(-1) ?? ''}` },
    {
      reply: MailReply.SIGNED_IN,
      text: `AUTH PLAIN ${base64Text(`\0${sender}\0${password.replaceAll(SPACE_PATTERN, '')}`)}`,
    },
    { reply: MailReply.ACCEPTED, text: `MAIL FROM:<${sender}>` },
    { reply: MailReply.ACCEPTED, text: `RCPT TO:<${recipient}>` },
    { reply: MailReply.SEND_CONTENT, text: 'DATA' },
    { reply: MailReply.ACCEPTED, text: `${mailText(message)}.` },
  ];
  await requireReply(reader, MailReply.READY);
  for (const { reply, text } of steps) {
    await writer.write(encoder.encode(`${text}${LINE_BREAK}`));
    await requireReply(reader, reply);
  }
}

async function requireReply(reader: ByteReader, expected: string): Promise<void> {
  const decoder = new TextDecoder();
  let received = '';
  let code: string | null = null;
  while (code == null) {
    const { done, value } = await reader.read();
    if (done) {
      throw new MailRefusedError(`The mail server left before the reply ${expected}`);
    }
    received += decoder.decode(value, { stream: true });
    code = REPLY_PATTERN.exec(received)?.groups?.code ?? null;
  }
  if (code !== expected) {
    throw new MailRefusedError(`The mail server answered ${code} instead of ${expected}`);
  }
}

type ByteReader = ReadableStreamDefaultReader<Uint8Array<ArrayBuffer>>;

type MailStreams = {
  readable: ReadableStream<Uint8Array<ArrayBuffer>>;
  writable: WritableStream<Uint8Array<ArrayBuffer>>;
};
