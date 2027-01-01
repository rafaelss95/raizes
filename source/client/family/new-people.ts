const people: NewPeople = { current: new Set(), shown: new Set() };

export function isNewPerson(id: string): boolean {
  return people.shown.has(id);
}

export function keepNewPeople(ids: ReadonlySet<string>): boolean {
  const hasMore = [...ids].some((id) => !people.shown.has(id));
  people.current = ids;
  people.shown = new Set([[...people.shown], [...ids]].flat());
  return hasMore;
}

export function shownNewPeople(): ReadonlySet<string> {
  return people.shown;
}

export function refreshNewPeople(): void {
  people.shown = people.current;
}

type NewPeople = { current: ReadonlySet<string>; shown: ReadonlySet<string> };
