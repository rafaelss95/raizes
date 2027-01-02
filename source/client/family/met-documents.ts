const meetings: Meetings = { lastId: null, onMeet: null };

export function listenToMetDocuments(onMeet: MeetDocument): void {
  meetings.onMeet = onMeet;
}

export function meetDocument(id: string): void {
  meetings.lastId = id;
  meetings.onMeet?.(id);
}

export function meetLastDocument(): void {
  if (meetings.lastId != null) {
    meetings.onMeet?.(meetings.lastId);
  }
}

type MeetDocument = (id: string) => void;

type Meetings = { lastId: string | null; onMeet: MeetDocument | null };
