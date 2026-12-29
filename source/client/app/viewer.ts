let viewerId: string | null = null;

export function currentViewerId(): string | null {
  return viewerId;
}

export function isViewer(id: string): boolean {
  return viewerId === id;
}

export function setViewer(id: string | null): void {
  viewerId = id;
}
