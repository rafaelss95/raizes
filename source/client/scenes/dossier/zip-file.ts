import { zipSync } from 'fflate';

const storedOption = { level: 0 } as const;
const ZIP_TYPE = 'application/zip';

export function zipFile(name: string, entries: ReadonlyArray<ZipEntry>): File {
  const files = withDistinctNames(entries).map(
    ({ bytes, name: entryName }) => [entryName, bytes] as const,
  );
  return new File([zipSync(Object.fromEntries(files), storedOption)], name, { type: ZIP_TYPE });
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
