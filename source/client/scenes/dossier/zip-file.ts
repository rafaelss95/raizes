const CHECKSUM_POLYNOMIAL = 3_988_292_384;
const CHECKSUM_START = 4_294_967_295;
const BYTE_VALUE_COUNT = 256;
const CENTRAL_HEADER_LENGTH = 46;
const CENTRAL_SIGNATURE = 33_639_248;
const DEFAULT_DAY = 33;
const END_LENGTH = 22;
const END_SIGNATURE = 101_010_256;
const LOCAL_HEADER_LENGTH = 30;
const LOCAL_SIGNATURE = 67_324_752;
const UNICODE_NAMES_FLAG = 2048;
const VERSION = 20;
const ZIP_TYPE = 'application/zip';

enum FieldSize {
  LONG = 4,
  SHORT = 2,
}

const checksums = Array.from({ length: BYTE_VALUE_COUNT }, (entry, value) => {
  let checksum = value;
  for (let bit = 0; bit < 8; bit += 1) {
    checksum = checksum % 2 === 0 ? checksum >>> 1 : (checksum >>> 1) ^ CHECKSUM_POLYNOMIAL;
  }
  return checksum;
});

export function zipFile(name: string, entries: ReadonlyArray<ZipEntry>): File {
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const directoryEntries: Uint8Array<ArrayBuffer>[] = [];
  let directoryLength = 0;
  let offset = 0;
  for (const { bytes, name: entryName } of withDistinctNames(entries)) {
    const writtenName = new TextEncoder().encode(entryName);
    const fields = [
      [FieldSize.SHORT, VERSION],
      [FieldSize.SHORT, UNICODE_NAMES_FLAG],
      [FieldSize.SHORT, 0],
      [FieldSize.SHORT, 0],
      [FieldSize.SHORT, DEFAULT_DAY],
      [FieldSize.LONG, checksumOf(bytes)],
      [FieldSize.LONG, bytes.length],
      [FieldSize.LONG, bytes.length],
      [FieldSize.SHORT, writtenName.length],
      [FieldSize.SHORT, 0],
    ] as const;
    const local = [[FieldSize.LONG, LOCAL_SIGNATURE], ...fields] as const;
    const central = [
      [FieldSize.LONG, CENTRAL_SIGNATURE],
      [FieldSize.SHORT, VERSION],
      ...fields,
      [FieldSize.SHORT, 0],
      [FieldSize.SHORT, 0],
      [FieldSize.SHORT, 0],
      [FieldSize.LONG, 0],
      [FieldSize.LONG, offset],
    ] as const;
    parts.push(header(LOCAL_HEADER_LENGTH, local), writtenName, bytes);
    directoryEntries.push(header(CENTRAL_HEADER_LENGTH, central), writtenName);
    directoryLength += CENTRAL_HEADER_LENGTH + writtenName.length;
    offset += LOCAL_HEADER_LENGTH + writtenName.length + bytes.length;
  }
  const end = header(END_LENGTH, [
    [FieldSize.LONG, END_SIGNATURE],
    [FieldSize.SHORT, 0],
    [FieldSize.SHORT, 0],
    [FieldSize.SHORT, entries.length],
    [FieldSize.SHORT, entries.length],
    [FieldSize.LONG, directoryLength],
    [FieldSize.LONG, offset],
    [FieldSize.SHORT, 0],
  ]);
  return new File([parts, directoryEntries, end].flat(), name, { type: ZIP_TYPE });
}

function checksumOf(bytes: Uint8Array): number {
  let checksum = CHECKSUM_START;
  for (const byte of bytes) {
    const place = (checksum ^ byte) & (BYTE_VALUE_COUNT - 1);
    checksum = (checksum >>> 8) ^ (checksums[place] ?? 0);
  }
  return (checksum ^ CHECKSUM_START) >>> 0;
}

function header(length: number, fields: ReadonlyArray<ZipField>): Uint8Array<ArrayBuffer> {
  const view = new DataView(new ArrayBuffer(length));
  let place = 0;
  for (const [size, value] of fields) {
    switch (size) {
      case FieldSize.LONG:
        view.setUint32(place, value, true);
        break;
      case FieldSize.SHORT:
        view.setUint16(place, value, true);
        break;
    }
    place += size;
  }
  return new Uint8Array(view.buffer);
}

function withDistinctNames(entries: ReadonlyArray<ZipEntry>): ReadonlyArray<ZipEntry> {
  const counts = new Map<string, number>();
  return entries.map(({ bytes, name }) => {
    const count = (counts.get(name) ?? 0) + 1;
    counts.set(name, count);
    const dot = name.lastIndexOf('.');
    const distinct = `${name.slice(0, dot)} (${String(count)})${name.slice(dot)}`;
    return { bytes, name: count === 1 ? name : distinct };
  });
}

export type ZipEntry = { bytes: Uint8Array<ArrayBuffer>; name: string };

type ZipField = readonly [FieldSize, number];
