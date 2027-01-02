# First visit

Who opens the site for the first time sees the opening film, and only the mark of the site may come before it. The film appears after its script, and on a slow network each kilobyte before it is a wait.

## What the page asks for

The script of the film is not in the first load, because whoever returns does not need it. The build finds the files that the film needs and the page does not have, and `source/client/page/opening-start.ts` writes them in a small script in the head. On a first visit, that script asks for them together with the page. Without it, they would wait for the whole page to arrive.

That script comes before the style of the page, because a script after a style waits for it.

The icon of the home screen is written inside the page, since Cloudflare Access refuses a request for it without the session. It is the last thing in the head, so the script and the style start before it.

## What waits for the mark

The mark of the site is drawn in the first seconds of the film. The measure of the screen and the place of each ancestor are only computed when the last line of the mark is drawn, while it stands still. They take a third of a second on a slow phone, and before the mark they would be time in front of an empty screen. Whoever skips the mark has them computed at once.

## Limits

`source/checks/first-visit-rules.ts` fails the build when the page does not ask for the files of the film, when they weigh too much, or when the page without the family data does. Before raising a limit, look for what the film does not use.

The drawing of the mark uses relative commands with one decimal place, which are a third smaller than the absolute ones with the same points. Keep a new drawing like that. Pass a new icon through `oxipng`, which makes it smaller without changing a pixel.
