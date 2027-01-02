# Texts of the documents

The transcription, the text in today's words, the summary, and its links are almost half of what the page would weigh, and the tree needs none of them. Both pages, of the family and of the guests, bring each document without them, and ask for them right after the first screen.

## Where the texts are

The build writes `dist/document-texts/all.jsonl`, with one document on each line. `isWorkerFile` keeps the whole folder from every visitor. `GET /api/documents/texts` sends only the lines of the documents that the person may read, so a reserved document leaves no trace in the answer. It answers 403 to a guest.

A guest has a file and an address of their own: `dist/document-texts/guests.json`, with the texts that `guest-family.ts` leaves, and `GET /api/documents/guest-texts`. The family asks there too when it opens `/guest/`, so it sees what a guest sees.

When the tree changes, `guest-page.ts` joins the texts to the family before it decides what a guest may see, and it fails when one is missing. It keeps the page and its texts together, from the same reduced family. A document without its text would look safe to show.

Never write the texts in `/assets`. A guest may read that folder, and the device keeps it for a year.

## Who waits

A part of `page-parts.ts` with `needsTexts: true` starts only after the texts arrive, so what is inside it can read `modernText`, `passages`, `summaryLinks`, and `todayText` as always. A tap before that waits and says that it is opening. Without a network, the notice offers to try again, and both the script and the texts are asked for again.

What runs in the first screen must not read those fields: they are empty there. `tests/client/family/reading-texts-client.test.ts` follows the imports of each part and fails when one reads them without `needsTexts`.

`keepReadingTexts` writes the texts into the documents that the page already has. The family stays the same object, so nothing that was computed from it is computed again. The corrections of the tree are applied again at that moment, because a correction needs the original text to compare.
