export class FakePath {
  readonly moves: string[] = [];

  closePath(): void {
    this.moves.push('close');
  }

  lineTo(): void {
    this.moves.push('line');
  }

  moveTo(): void {
    this.moves.push('move');
  }
}
