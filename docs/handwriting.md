# Handwriting

Some people of the tree have their name written by hand in an old document. The site shows that name in two places: a strip of the paper at the top of the person sheet, and the story that the opening film offers first.

## Data

A person has `handwriting` in the family file:

- `documentId` is the document where the name is written.
- `inks` are the pictures of the name alone, in gold over nothing, one for each line of writing.
- `strip` is the picture of the piece of paper around the name.
- `sentence` is optional and tells one thing that the document says.

The pictures are named after the picture of the document, like `doc-12-ink-10.webp` and `doc-12-strip-1.webp`. That name matters: the Worker gives them the access of `doc-12`, so a reserved document never shows a piece of itself. A new kind of picture of a document needs its name in `source/infrastructure/document-file.ts`.

`source/checks/handwriting-rules.ts` fails the build when a picture is missing or comes from another document, when the person is alive, or when the document does not name the person. Only handwriting of the time is used. A printed page or a modern transcription is not handwriting, even in a cursive font.

## Story

`lineageOf` of `source/client/scenes/lineage/lineage-steps.ts` chooses the names. It follows the ancestors of the person whose tree is open and stops at a link that is only probable. The line with the most written names wins when it has at least four. Otherwise the story shows the nearest written ancestors. With fewer than two names there is no story, and the opening film keeps its other paths.

The screen and its pictures load when someone opens the story, never with the opening film.

## Whose family comes first

`source/client/family/viewer-family.ts` tells how close a person is to who is looking: the person linked to the email, or the one that a guest chose in "Ver como". The best stories, the branches, and the archive use it to begin with that family. A guest who chose nobody sees the usual order.
