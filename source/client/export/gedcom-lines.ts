const LINE_BREAK = '\r\n';
const LINE_BREAK_PATTERN = /\r\n?|\n/u;
const LONGEST_PART_LENGTH = 200;
const LONGEST_VALUE_LENGTH = 240;
const SAFE_END_PATTERN = /^[^]*[^\s@](?=[^\s@])/u;
const SPACES_PATTERN = /\s+/gu;

export function gedcomLines(records: ReadonlyArray<GedcomNode>): string {
  return records.flatMap((record) => linesOf(record, 0)).join(LINE_BREAK) + LINE_BREAK;
}

export function gedcomNode(
  tag: string,
  value = '',
  children: ReadonlyArray<GedcomNode> = [],
): GedcomNode {
  return { children, tag, value: shortValue(value) };
}

export function gedcomPointer(tag: string, id: string): GedcomNode {
  return { children: [], pointer: id, tag, value: '' };
}

export function gedcomRecord(
  tag: string,
  id: string,
  children: ReadonlyArray<GedcomNode>,
): GedcomNode {
  return { children, id, tag, value: '' };
}

export function gedcomText(tag: string, text: string, { id }: TextRecord = {}): GedcomNode {
  const [first = [], ...others] = text
    .split(LINE_BREAK_PATTERN)
    .map((line) => partsOf(line.trim()));
  const [value = '', ...rest] = first;
  const children = [
    rest.map((part) => rawNode('CONC', part)),
    others.flatMap(([start = '', ...next]) =>
      [rawNode('CONT', start), next.map((part) => rawNode('CONC', part))].flat(),
    ),
  ].flat();
  return { children, tag, value, ...(id != null && { id }) };
}

function linesOf(node: GedcomNode, level: number): ReadonlyArray<string> {
  const { children, id, pointer, tag, value } = node;
  const written = pointer == null ? value.replaceAll('@', '@@') : `@${pointer}@`;
  const line = [String(level), id == null ? [] : `@${id}@`, tag, written.length > 0 ? written : []]
    .flat()
    .join(' ');
  return [line, ...children.flatMap((child) => linesOf(child, level + 1))];
}

function partsOf(line: string): ReadonlyArray<string> {
  const parts: string[] = [];
  let rest = line;
  while (rest.length > LONGEST_PART_LENGTH) {
    const [part = rest.slice(0, LONGEST_PART_LENGTH)] =
      SAFE_END_PATTERN.exec(rest.slice(0, LONGEST_PART_LENGTH + 1)) ?? [];
    parts.push(part);
    rest = rest.slice(part.length);
  }
  return [...parts, rest];
}

function rawNode(tag: string, value: string): GedcomNode {
  return { children: [], tag, value };
}

function shortValue(value: string): string {
  const text = value.replaceAll(SPACES_PATTERN, ' ').trim();
  return text.length > LONGEST_VALUE_LENGTH ? `${text.slice(0, LONGEST_VALUE_LENGTH - 1)}…` : text;
}

export type GedcomNode = {
  children: ReadonlyArray<GedcomNode>;
  id?: string;
  pointer?: string;
  tag: string;
  value: string;
};

type TextRecord = { id?: string };
