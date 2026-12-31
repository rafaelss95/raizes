export class FakeStyleSheet {
  text = '';

  replaceSync(text: string): void {
    this.text = text;
  }
}
