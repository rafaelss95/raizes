import { PDFDocument, PDFRawStream } from '@cantoo/pdf-lib';
import { inflateSync } from 'node:zlib';

const HEXADECIMAL = 'hex';
const SHOWN_TEXT_PATTERN = /<([\dA-F]+)> Tj/gu;
const WINDOWS_ENCODING = 'windows-1252';

export async function pageTexts(bytes: Uint8Array): Promise<ReadonlyArray<string>> {
  const book = await PDFDocument.load(bytes);
  return book.getPages().map(({ node }) => {
    const contents = node.normalizedEntries().Contents;
    const texts = (contents?.asArray() ?? []).flatMap((reference) => {
      const stream = book.context.lookup(reference);
      return stream instanceof PDFRawStream ? shownTexts(stream) : [];
    });
    return texts.join('\n');
  });
}

function shownTexts(stream: PDFRawStream): ReadonlyArray<string> {
  const program = inflateSync(stream.getContents()).toString('latin1');
  const decoder = new TextDecoder(WINDOWS_ENCODING);
  return [...program.matchAll(SHOWN_TEXT_PATTERN)].map(([, codes = '']) =>
    decoder.decode(Buffer.from(codes, HEXADECIMAL)),
  );
}
