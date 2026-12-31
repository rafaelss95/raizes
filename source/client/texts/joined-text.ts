export function capitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

export function listedText(items: ReadonlyArray<string>): string {
  const last = items.at(-1) ?? '';
  return items.length <= 1 ? last : `${items.slice(0, -1).join(', ')} e ${last}`;
}

export function spaced(text: string): string {
  return text.length === 0 ? '' : ` ${text}`;
}
