# Proof of each link

The build refuses a link between a person and a parent whose level asks for a proof that `data/family.json` does not have. The rule is in `source/checks/level-proof-rules.ts`. It names nobody: it says which person of the file, by position, and what is missing.

| Level                   | What the file needs                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| Confirmed by a document | The record of a document that says who the parent is, or `parentSources` with the documents or an address |
| Confirmed by the family | Someone of the tree, as `{person:id}`, in `sources`                                                       |
| Very probable, `copy`   | `parentSources` with the copy                                                                             |
| Very probable, `match`  | `matchClues` with enough clues                                                                            |
| Probable                | The reason, as in [Link confidence](operations.md#link-confidence)                                        |

Both weak levels also need the sentence that starts with `Falta` in the note about the parents.

## Where the parents are written

`parentSources` has one entry for each parent, with the `id` of the parent and the list `sources`. An entry counts only while that person is the parent. Each source is the `id` of a document, an address, or a text that is also in `sources` of the person. Leave it out when the record of a document already has the parent in the role `father` or `mother` of that person.

Together, the documents of a confirmed parent must cite the person and the parent, so two papers can prove one link. A later book, a study, or an index never confirms. The rule does not read the paper: whoever writes the field must have seen the parent there.

## What makes a match

`matchClues` lists what agrees, each kind once. `level-proof-rules.ts` says how many it takes, and it takes fewer when one of them is `sibling`, `spouse`, or `testimony`. A fact read only in a book does not count.

- `child-name`: the paper has a child of that couple with the name of the person
- `date`: the age or the date fits
- `descendant-name`: a child or a grandchild has the name that the family of the parent would give
- `godparent`: the same people are godparents or witnesses
- `household`: they lived in the same house
- `occupation`: the same trade or office
- `parent-name`: the paper has the full name of a parent whom another paper of the family names
- `place`: the same parish or town
- `relative`: a paper calls them by another kinship that fits, such as an aunt or a brother-in-law
- `shared-name`: the person has the name or the surname of the parent
- `sibling`: a paper calls the person, or the spouse, a sibling or an in-law of someone whose parents are known
- `spouse`: a document names one parent, and the other was married to that one
- `testimony`: a witness or the family said it in a paper of the time, without having seen it

Neither field reaches the page.
