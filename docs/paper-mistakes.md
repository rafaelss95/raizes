# Mistakes of the papers

`?stories=discoveries,mistakes` lists what a paper says wrong, what is right, and how we know it. The notes of the person stay as they are.

## What someone writes

A mistake is an item of `mistakes`, in `record` of the document in `data/family.json`:

- `kind`: `paper` when the paper itself is wrong, `print` when a printed copy is, and `index` when the index of FamilySearch is and the paper is right.
- `personIds`: who the mistake is about. Only people who died.
- `written`: what it says, with its own words in quotation marks.
- `right`: what it should say. The site puts "the right is" before it, in `recorded-texts.ts`.
- `proof`: how we know it, in whole sentences.

Write only a mistake that another paper, or the rest of the same paper, proves. Two papers that disagree, a word that is hard to read, and a probable correction stay in a note.

The build refuses a mistake about nobody of the tree, one without a proof, and one whose quoted words are not in the transcription. An index has no transcription here, and neither have some printed pages, so the build does not look for those words.

## What the site computes

`source/family-file/age-mistakes.ts` compares each age with the day of birth, so nobody writes a wrong age in years. It needs the full date of the paper, a full date of birth that a document proves, and a certain match. Papers of the same year that repeat the same age share a card. The ages of the lists of residents stay out, because a list has no day and its ages are rough.
