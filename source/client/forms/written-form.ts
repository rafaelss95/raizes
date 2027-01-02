export function isMarkedIn(form: WrittenForm, name: string): boolean {
  return form.has(name);
}

export function submittedForm(form: HTMLFormElement): WrittenForm {
  return new Map(
    [...new FormData(form)].flatMap(([name, value]): ReadonlyArray<readonly [string, string]> =>
      typeof value === 'string' ? [[name, value]] : [],
    ),
  );
}

export function textIn(form: WrittenForm, name: string): string {
  return form.get(name)?.trim() ?? '';
}

export type WrittenForm = ReadonlyMap<string, string>;
