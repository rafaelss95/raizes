# Rules of the family file

The build refuses `data/family.json` when it breaks one of these rules, so nobody has to remember them. A message gives the position of the item and never a name, because the log of the build is public.

| Rules in `source/checks` | What the build refuses                                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reference-rules.ts`     | Two items of a list with the same `id`, and a person, document, place, or hypothesis that does not exist                                                                                                |
| `paper-rules.ts`         | A kind of document without a group in `archive-texts.ts`, a sheet without its picture or thumbnail, and a transcription without `record`                                                                |
| `paper-rules.ts`         | A link of a person that opens a document the sheet already shows, and an item of `sourcePages` that is written twice or that no source uses                                                             |
| `life-rules.ts`          | A death without `isDeceased`, `isDeceased` of someone without a death who was born less than 100 years ago, a date proven by a paper that is not named, and a city that the map does not have           |
| `word-rules.ts`          | Outside quotation marks, a word of the old papers, a form of "morrer", or an em dash, a teller written as text instead of `{person:<id>}`, and a discovery that does not give the full name of everyone |
| `mistake-rules.ts`       | A mistake of a paper about nobody of the tree, without how we know it, or with quoted words that the transcription does not have                                                                        |
| `private-name-rules.ts`  | The full name of someone of the family in a public file of the repository                                                                                                                               |

A new word of the old papers goes in `source/client/texts/word-rule-texts.ts`.

## What nobody writes

- `factSources` of a fact that a document of the same kind and year already proves. `source/family-file/owned-sources.ts` names the document of the person, unless it is only a clue. Write the source only when it is another one.
- A link to a document that cites the person, or to an index record. The sheet lists both by itself, and the GEDCOM file does too.

## Long lists

`source/checks/spread-rules.ts` refuses `Math.max(...list)` and `Math.min(...list)`. A list that grows with the family stops a phone that way. Use `greatest` and `least` of `source/domain/extremes.ts`. The design system is the exception, because it imports nothing of the site and its lists are short.
