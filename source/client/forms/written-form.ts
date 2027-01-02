const CHECKBOX = 'checkbox';
const fieldTags = ['input', 'select', 'textarea'] as const;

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

export function writtenForm(holder: ParentNode): WrittenForm {
  const fields: WrittenField[] = [];
  for (const tag of fieldTags) {
    fields.push(...holder.querySelectorAll<WrittenField>(tag));
  }
  return new Map(
    fields.flatMap((field): ReadonlyArray<readonly [string, string]> => {
      const { element: name } = field.dataset;
      const isUnmarked =
        field instanceof HTMLInputElement && field.type === CHECKBOX && !field.checked;
      return name == null || isUnmarked ? [] : [[name, field.value]];
    }),
  );
}

type WrittenField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export type WrittenForm = ReadonlyMap<string, string>;
