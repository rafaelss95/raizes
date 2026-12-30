const acceptedReplies = new Map([
  ['AUTH', '235 Accepted'],
  ['DATA', '354 Go ahead'],
]);
const encoder = new TextEncoder();
const LAST_LINE = '\r\n.\r\n';
export const mailServer: MailServer = {
  failure: null,
  greeting: '220 Ready',
  letters: [],
  lines: [],
};

export function connect(): MailSocket {
  const answers: ReadableStreamDefaultController<Uint8Array>[] = [];
  const readable = new ReadableStream<Uint8Array>({
    start: (controller): void => {
      answers.push(controller);
    },
  });
  const say = (text: string): void => {
    for (const answer of answers) {
      answer.enqueue(encoder.encode(text.length === 0 ? text : `${text}\r\n`));
    }
  };
  const close = (): Promise<void> => {
    answers.pop()?.close();
    return Promise.resolve();
  };
  say(mailServer.greeting);
  const writable = new WritableStream<Uint8Array>({
    write: (bytes): void => {
      const text = new TextDecoder().decode(bytes);
      if (text.endsWith(LAST_LINE)) {
        mailServer.letters.push(text);
        say('250 Queued');
        return;
      }
      const line = text.trim();
      mailServer.lines.push(line);
      if (mailServer.failure != null && line.includes(mailServer.failure)) {
        say('535 Refused');
        return;
      }
      const [command = ''] = line.split(' ');
      say(
        command === 'EHLO'
          ? '250-Welcome\r\n250 AUTH PLAIN'
          : (acceptedReplies.get(command) ?? '250 Fine'),
      );
    },
  });
  return { close, readable, writable };
}

export function restartMailServer(): void {
  Object.assign(mailServer, { failure: null, greeting: '220 Ready', letters: [], lines: [] });
}

export function letterTexts(): ReadonlyArray<string> {
  return mailServer.letters.map((letter) =>
    [...letter.matchAll(/base64\r\n\r\n(?<content>[\w+/=\r\n]+)--/gu)]
      .map(({ groups }) => Buffer.from(groups?.content ?? '', 'base64').toString('utf8'))
      .join('\n'),
  );
}

export function letterRecipients(): ReadonlyArray<string> {
  return mailServer.letters.map(
    (letter) => /^To: <(?<email>.*)>\r$/mu.exec(letter)?.groups?.email ?? '',
  );
}

type MailServer = { failure: string | null; greeting: string; letters: string[]; lines: string[] };

type MailSocket = {
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array>;
  writable: WritableStream<Uint8Array>;
};
