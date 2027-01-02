import type { FamilyDocument } from '#source/client/family/family-types';
import type { Point } from '#source/client/motion/curves';
import type { ReadingProgress } from '#source/client/scenes/documents/reading-progress';
import type { ReadingRequest } from '#source/client/scenes/documents/reading-requests';
import type { LinePlace } from '#source/client/scenes/documents/reading-script';
import type { ReadingSpeed } from '#source/client/scenes/documents/reading-speed';
import type { ReadingStart } from '#source/client/scenes/documents/reading-start';
import type { ReadingScroll, ReadingView } from '#source/client/scenes/documents/reading-view';
import type { SheetImage } from '#source/client/scenes/documents/sheet-pictures';
import type { SpokenView } from '#source/client/scenes/documents/spoken-reading';
import { pageAction } from '#source/client/app/page-actions';
import { Store } from '#source/client/app/store';
import { VALUE_SEPARATOR } from '#source/client/app/window-values';
import { noop } from '#source/client/design-system/noop';
import { isLockedDocument } from '#source/client/family/document-access';
import { TextPart } from '#source/client/family/document-text';
import { family } from '#source/client/family/family-store';
import { addCameraGestures } from '#source/client/scenes/camera/camera-gestures';
import { afterPaint } from '#source/client/scenes/documents/after-paint';
import { DocumentReader } from '#source/client/scenes/documents/document-reader';
import { setPlaceOf } from '#source/client/scenes/documents/document-sets';
import { PictureState } from '#source/client/scenes/documents/picture-state';
import { openPersonOf } from '#source/client/scenes/documents/read-person';
import { openReading } from '#source/client/scenes/documents/reading-requests';
import { chooseSpeed, speedRate } from '#source/client/scenes/documents/reading-speed';
import { ReadingStage } from '#source/client/scenes/documents/reading-stage';
import { foundTab, readingStart } from '#source/client/scenes/documents/reading-start';
import { itemId, readingTexts } from '#source/client/scenes/documents/reading-texts';
import { aloudIds, firstView, ScrollGoal } from '#source/client/scenes/documents/reading-view';
import { loadedPicture, releasePicture } from '#source/client/scenes/documents/sheet-pictures';
import {
  isLockedOnlyForOther,
  shownDocument,
} from '#source/client/scenes/documents/shown-documents';
import { SpokenReading } from '#source/client/scenes/documents/spoken-reading';
import { joinedPlaces, personPassage } from '#source/client/scenes/documents/text-places';

const QUICK_LOADING_IN_MILLISECONDS = 240;
const sessions = new WeakMap<ReadingRequest, ReadingSession>();

export class ReadingSession {
  readonly familyDocument: FamilyDocument;
  readonly isLocked: boolean;
  readonly isLockedForOther: boolean;
  readonly scrolls = new Store<ReadingScroll | null>(null);
  readonly view: Store<ReadingView>;
  #asked: Promise<SheetImage> | null = null;
  readonly #images: SheetImage[] = [];
  #live: LiveReading | null = null;
  readonly #searchText: string;
  readonly #start: ReadingStart;

  constructor(written: FamilyDocument, { opening }: ReadingRequest) {
    const { isAsYourself = false, isFromEnd = false, personId = '', searchText = '' } = opening;
    const familyDocument = isAsYourself ? written : shownDocument(written);
    const passageIndex = personPassage(familyDocument, personId);
    this.familyDocument = familyDocument;
    this.isLocked = isLockedDocument(familyDocument);
    this.isLockedForOther = isLockedOnlyForOther(written);
    this.#searchText = searchText;
    this.#start = readingStart(familyDocument, { isFromEnd, passageIndex, searchText });
    this.view = new Store(firstView(readingTexts(familyDocument, [])));
  }

  askPicture(): void {
    const [first] = this.familyDocument.sheets;
    if (!this.isLocked && first != null) {
      this.#asked ??= loadedPicture(first.file);
      this.#asked.catch(noop);
    }
  }

  changeSpeed(speed: ReadingSpeed): void {
    chooseSpeed(speed);
    this.#show({ speed });
    this.#useSpeed(speed);
  }

  choose(ids: ReadonlyArray<string>): void {
    const { texts } = this.view.current();
    const chosenIds = new Set(ids);
    const places = Object.values(TextPart).flatMap((part) =>
      texts[part].flatMap((item) => (chosenIds.has(item.id) ? item.places : [])),
    );
    this.#silence();
    this.#show({ chosenIds });
    this.#live?.reader.showPlaces(joinedPlaces(places));
  }

  chooseTab(tab: TextPart): void {
    this.#silence();
    this.#show({ tab });
    this.#live?.reader.skip();
    this.#scroll(ScrollGoal.TABS);
  }

  close(): void {
    const live = this.#live;
    this.#live = null;
    live?.leaving.abort();
    live?.spoken.silence();
    live?.reader.close();
    for (const images of this.#images.splice(0)) {
      releasePicture(images);
    }
    this.#forgetPicture().catch(noop);
  }

  compare(): void {
    this.#silence();
    this.#live?.reader.skip();
    pageAction('openCompare')(this.familyDocument.id);
  }

  correct(part: TextPart): void {
    this.#silence();
    pageAction('openCorrection')([this.familyDocument.id, part].join(VALUE_SEPARATOR));
  }

  goOn(): void {
    const { id } = this.familyDocument;
    const live = this.#live;
    if (live == null) {
      return;
    }
    live.spoken.silence();
    if (this.isLocked) {
      openReading(id, { isAsYourself: true });
      return;
    }
    switch (live.reader.stage) {
      case ReadingStage.FINISHED:
        this.#readAgain();
        break;
      case ReadingStage.LOADING:
        openReading(id, { searchText: this.#searchText });
        break;
      case ReadingStage.READING:
        live.reader.skip();
        break;
    }
  }

  listen(part: TextPart): void {
    this.#live?.spoken.listen(part);
  }

  listenOnScreen(): void {
    this.listen(this.#live?.spoken.part ?? this.#partOnScreen());
  }

  openPerson(id: string): void {
    openPersonOf(id);
  }

  point(point: Point | null): void {
    const reader = this.#live?.reader;
    if (reader == null) {
      return;
    }
    reader.pointAt(point);
    const isFinished = reader.stage === ReadingStage.FINISHED;
    const pointed = isFinished && point != null ? reader.lineAt(point) : null;
    if (!isSameLine(pointed, this.view.current().pointed)) {
      this.#show({ pointed });
    }
  }

  start(canvas: HTMLCanvasElement): () => void {
    const leaving = new AbortController();
    afterPaint(() => this.#open(canvas), leaving.signal);
    return () => {
      leaving.abort();
      this.close();
    };
  }

  turn(step: number): void {
    const reader = this.#live?.reader;
    if (reader == null) {
      return;
    }
    const wantedIndex = reader.shownSheetIndex + step;
    const { nextId, previousId } = setPlaceOf(this.familyDocument);
    const siblingId = step > 0 ? nextId : previousId;
    this.#silence();
    if (wantedIndex >= 0 && wantedIndex < this.familyDocument.sheets.length) {
      reader.goToSheet(wantedIndex);
    } else if (siblingId != null) {
      openReading(siblingId, { isFromEnd: step < 0, searchText: this.#searchText });
    }
  }

  #fail(reader: DocumentReader): void {
    if (this.#live?.reader === reader) {
      reader.open(this.familyDocument);
      this.#show({ isFinished: true, picture: PictureState.BROKEN });
    }
  }

  #follow(progress: ReadingProgress): void {
    const { isFinished, progress: earlier } = this.view.current();
    this.#show({ isFinished: progress.isFinished, progress });
    if (progress.readingIndex != null && progress.readingIndex !== earlier?.readingIndex) {
      this.#scroll(ScrollGoal.READING_LINE, itemId(TextPart.TRANSCRIPTION, progress.readingIndex));
    }
    if (progress.isFinished && !isFinished && !this.#isTextInUse()) {
      this.#scroll(ScrollGoal.END);
    }
  }

  #followVoice(spoken: SpokenView): void {
    this.#show({ spoken });
    const [first] = aloudIds(spoken);
    if (first != null) {
      this.#scroll(ScrollGoal.SPOKEN, first);
    }
  }

  async #forgetPicture(): Promise<void> {
    const asked = this.#asked;
    this.#asked = null;
    if (asked != null) {
      releasePicture(await asked);
    }
  }

  #goToStart(reader: DocumentReader): void {
    const { hit, isFromEnd, passageIndex, searched, sheetIndex } = this.#start;
    if (isFromEnd) {
      reader.goToSheet(sheetIndex);
    } else if (hit != null) {
      const { part, place } = hit;
      const texts = readingTexts(this.familyDocument, searched);
      this.#show({ isFinished: true, tab: foundTab(part), texts });
      if (place == null) {
        reader.skip();
      } else {
        const { lineIndex, passageIndex: passage } = place;
        reader.showPlaces([{ firstLine: lineIndex, lastLine: lineIndex, passage }]);
      }
      this.#scroll(ScrollGoal.FOUND, part);
    } else if (passageIndex > 0) {
      reader.goToPassage(passageIndex);
    }
  }

  #isTextInUse(): boolean {
    const { chosenIds, spoken, tab } = this.view.current();
    return chosenIds.size > 0 || aloudIds(spoken).length > 0 || tab === TextPart.TODAY;
  }

  #listenToCanvas(canvas: HTMLCanvasElement, reader: DocumentReader, signal: AbortSignal): void {
    addCameraGestures(canvas, {
      camera: () => reader.camera,
      change: (camera) => reader.moveTo(camera),
      limits: () => reader.limits(),
      tap: (point) => this.#tap(reader, point),
    });
    const observer = new ResizeObserver(() => reader.measure());
    observer.observe(canvas);
    signal.addEventListener('abort', () => observer.unobserve(canvas));
  }

  async #loadSheets(reader: DocumentReader): Promise<void> {
    for (const [index, { file }] of this.familyDocument.sheets.entries()) {
      const asked = this.#asked ?? loadedPicture(file);
      this.#asked = null;
      const sheetImages = await asked;
      if (this.#live?.reader !== reader) {
        releasePicture(sheetImages);
        return;
      }
      this.#images.push(sheetImages);
      if (index === this.#start.sheetIndex) {
        this.#show({ picture: PictureState.READY });
        reader.start(this.#images);
        this.#goToStart(reader);
      }
    }
  }

  #open(canvas: HTMLCanvasElement): void {
    const reader = new DocumentReader(canvas, (progress) => this.#follow(progress));
    const spoken = new SpokenReading(this.familyDocument, reader, {
      onChange: (view): void => this.#followVoice(view),
      onRestart: (): void => this.#readAgain(),
    });
    const leaving = new AbortController();
    this.#live = { leaving, reader, spoken };
    this.#useSpeed(this.view.current().speed);
    reader.open(this.familyDocument);
    leaving.signal.addEventListener('abort', spoken.watch());
    if (this.isLocked) {
      this.#show({ picture: PictureState.READY });
      return;
    }
    this.#listenToCanvas(canvas, reader, leaving.signal);
    const waiting = setTimeout(() => this.#waitLonger(), QUICK_LOADING_IN_MILLISECONDS);
    leaving.signal.addEventListener('abort', () => clearTimeout(waiting));
    this.#loadSheets(reader).catch(() => this.#fail(reader));
  }

  #partOnScreen(): TextPart {
    return this.familyDocument.passages.length === 0 ? TextPart.SUMMARY : this.view.current().tab;
  }

  #readAgain(): void {
    this.#show({ chosenIds: new Set() });
    this.#live?.reader.readAgain();
    this.#scroll(ScrollGoal.TOP);
  }

  #scroll(goal: ScrollGoal, id: string | null = null): void {
    this.scrolls.change({ goal, id });
  }

  #show(changes: Partial<ReadingView>): void {
    this.view.change({ ...this.view.current(), ...changes });
  }

  #silence(): void {
    this.#live?.spoken.silence();
  }

  #tap(reader: DocumentReader, point: Point): void {
    switch (reader.stage) {
      case ReadingStage.FINISHED: {
        const personId = reader.personAt(point);
        if (personId != null) {
          this.openPerson(personId);
        }
        break;
      }
      case ReadingStage.LOADING:
        break;
      case ReadingStage.READING:
        this.#silence();
        reader.skip();
        break;
    }
  }

  #useSpeed(speed: ReadingSpeed): void {
    const rate = speedRate(speed);
    this.#live?.reader.pace.changeRate(rate);
    this.#live?.spoken.changeRate(rate);
  }

  #waitLonger(): void {
    switch (this.view.current().picture) {
      case PictureState.BROKEN:
      case PictureState.LOADING:
      case PictureState.READY:
        break;
      case PictureState.WAITING:
        this.#show({ picture: PictureState.LOADING });
        break;
    }
  }
}

export function sessionOf(request: ReadingRequest): ReadingSession | null {
  const known = sessions.get(request);
  if (known != null) {
    return known;
  }
  const written = family().documents.find(({ id }) => id === request.id);
  if (written == null) {
    return null;
  }
  const session = new ReadingSession(written, request);
  sessions.set(request, session);
  return session;
}

function isSameLine(one: LinePlace | null, other: LinePlace | null): boolean {
  return one?.lineIndex === other?.lineIndex && one?.passageIndex === other?.passageIndex;
}

type LiveReading = { leaving: AbortController; reader: DocumentReader; spoken: SpokenReading };
