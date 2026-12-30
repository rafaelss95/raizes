const BOUNDARY = 'raizes-parts';
const LINE_BREAK = '\r\n';
const LINE_PATTERN = /.{1,76}/gu;

export function mailText(message: MailMessage): string {
  const { html, recipient, sender, senderName, stopAddress, subject, text } = message;
  const [, domain = ''] = sender.split('@');
  return [
    `From: ${encodedWord(senderName)} <${sender}>`,
    `To: <${recipient}>`,
    `Subject: ${encodedWord(subject)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    `List-Unsubscribe: <${stopAddress}>`,
    'Auto-Submitted: auto-generated',
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${BOUNDARY}"`,
    '',
    partLines('text/plain', text),
    partLines('text/html', html),
    `--${BOUNDARY}--`,
    '',
  ]
    .flat()
    .join(LINE_BREAK);
}

export function base64Text(text: string): string {
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary);
}

function encodedWord(text: string): string {
  return `=?UTF-8?B?${base64Text(text)}?=`;
}

function partLines(type: string, content: string): ReadonlyArray<string> {
  return [
    `--${BOUNDARY}`,
    `Content-Type: ${type}; charset=utf-8`,
    'Content-Transfer-Encoding: base64',
    '',
    ...(base64Text(content).match(LINE_PATTERN) ?? []),
  ];
}

export type MailMessage = {
  html: string;
  recipient: string;
  sender: string;
  senderName: string;
  stopAddress: string;
  subject: string;
  text: string;
};
