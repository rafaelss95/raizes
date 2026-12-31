import type { PrintAnswer, PrintRequest } from '#source/client/scenes/print-tree/print-file';
import { printedSheet } from '#source/client/scenes/print-tree/sheet-pdf';

addEventListener('message', ({ data }: MessageEvent<PrintRequest>) => {
  answer(data).catch(() => {
    send({ bytes: null });
  });
});

async function answer({ sheet, ...paper }: PrintRequest): Promise<void> {
  send({ bytes: await printedSheet(sheet, paper) });
}

function send(message: PrintAnswer): void {
  postMessage(message, { transfer: message.bytes == null ? [] : [message.bytes.buffer] });
}
