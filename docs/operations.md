# Operations

This guide covers local development, the encrypted files, the build, and the Cloudflare Worker that serves the site.

## Local development

1. Install Node 22.23.5, the version in `.node-version`, and pnpm.
2. Run `pnpm install`. It also writes the Git hooks, so every commit runs `toolkit check`.
3. Run `pnpm run dev` and open `http://localhost:8787`.

`pnpm run dev` builds the site into `dist` before Wrangler starts. Wrangler serves the site at `/` and runs the Worker for `/api`, with a local copy of Workers KV.

## Encrypted files

The family data stays in this public repository encrypted with [git-crypt](https://github.com/AGWA/git-crypt). `.gitattributes` marks these paths with `filter=git-crypt diff=git-crypt`:

- `data/**`, the family file that the page reads, the tree, and the research notes
- `source/client/public/documents/**`, the pictures of documents
- `toolkit.secret.json`, what the configuration of the toolkit cannot show

Never commit family data outside those paths. `toolkit encrypted`, part of `pnpm run check`, fails when a file in one of them is committed in plain text. Git encrypts a file only on a machine that has the key, so unlock the repository before the first `git add` of such a file.

The key is the secret `GIT_CRYPT_KEY`, in base64, in the GitHub Actions secrets of the repository and in the build variables of the Worker. Its owner keeps a copy outside the repository, because nothing recovers the files without it. Never write the key in a file of the repository, in a log, or in a message.

To open the files on your machine, use one of these:

- Run `git-crypt unlock <key file>`, which also encrypts what you commit from then on.
- Set `GIT_CRYPT_KEY` and run `pnpm exec toolkit open`, which only opens the files for a build. Git still sees them as changed, so do not commit after it.

In CI, the setup action runs `toolkit unlock` with the same secret. A pull request from a fork gets no secret, so its files stay encrypted.

## Build

`pnpm run build` runs Vite, which writes into `dist`, the folder that Wrangler publishes. Vite fills `source/client/index.html` with the body that `source/client/features/page-shell` draws in React, the texts in `source/client/texts`, and the family in `data/family.json`, and it copies `source/client/public`. Its `prebuild` step runs `toolkit open`, which opens the encrypted files in a build outside GitHub Actions, such as Workers Builds.

The build fails, and leaves no `dist` behind, in these cases. `scripts/build.ts` checks the family and then runs `toolkit built-assets`, which checks the rest with the settings of `toolkit.config.json`. A placeholder page skips that second part:

- A file of the site is still encrypted, so no unreadable page is published.
- `_headers`, `robots.txt`, or the page stops telling search engines to stay away.
- `data/family.json` is missing or still encrypted. The build can then write a placeholder page from `source/client/page/placeholder-page.tsx`, and that page must never replace the live site. So the build writes it only with `PLACEHOLDER_PAGE=allowed`, which `scripts/dev.ts` and the build job of CI set, and a deploy never does.
- `data/family.json` writes a field that the site computes, or has someone with no link to the rest of the tree.
- `data/family.json` writes a date, an hour, a sheet, or the end of a sentence out of the standard. `source/checks/format-rules.ts` names the place and shows how to write it.
- The card, the panel, the family sheet, and the book do not say the same about someone. `source/checks/same-data-rules.ts` reads every person, so a new reader of a date or a place must use `source/client/family/written-moment.ts` and `source/client/panel/facts.ts`.
- A text color has too little contrast on its background. `source/checks/contrast-rules.ts` reads the colors of both themes.
- The script or the style of the page, or the script of the book, passes its compressed size in `builtSizeLimits`.

### What the site computes

`data/family.json` holds only what someone read or decided. `source/family-file` computes the rest when the build reads the file, so a new person or document cannot leave it out of date:

- Of a person: `children`, in the order of birth, `generation`, `isCollateral`, and the short dates of the card, `shortBirth` and `shortDeath`. A card shows the year of the baptism with `~` when nothing tells the birth, and only the year of a death that is `indexed` or `probable`.
- Of a document: `thumbnail`, the small picture of the first sheet. Write it only for another picture.
- Of a hypothesis: `badge`, and `branch` from its `personIds`. Write `branch` only when it has nobody.
- Of a branch: `explanation`. Of a place: `fromText` and `inText`. Write these two only when the name takes an article.
- Of the family: `brandLabel`, `description`, `reviewerName`, and `updateText`, which takes the day of the last item of `updates`.

Siblings without a date of birth keep the order of the list of people. `source/checks/computed-field-rules.ts` refuses a file that writes a computed field.

### What each document says

`record` of a document in `data/family.json` keeps what the paper says, read once. `source/client/family/document-record.ts` has the fields:

- `facts`: what happened, with the date and the place.
- `people`: everyone the paper cites, with the role, the name as written, and the age, occupation, birthplace, residence, and marital status when the paper says them. `of` is the `id` of the cited person that the role is about: the father of the groom has the `id` of the groom.
- `filiation` of a cited person: `illegitimate`, `legitimate`, or `natural`, as the paper calls the child. Nothing when the paper does not say it.
- `matters`: the cases that the paper tells, for the discoveries. `mistakes`: what it says wrong, in [paper mistakes](paper-mistakes.md).
- `places`: the lines of the transcription that say it.
- `unread`: what the paper has and nobody could read. Never fill it in.

`match` is not on the paper. It says who we concluded the person is in the tree. A probable match needs a `reason`. Leave `match` out when nobody knows.

`source/checks/document-record-rules.ts` refuses a name that is not on its lines, and people, places, or roles that do not exist. Guests do not receive `record`.

`source/family-file/recorded-facts.ts` fills a person from the records that cite them, so nobody copies a paper by hand. What `data/family.json` writes always wins, one field at a time:

- `birth`: around the year that the age gives, from the youngest age, and the birthplace when every paper agrees on it.
- `death`: before the first paper that says that the person was already dead.
- `factSources`: the documents that tell each fact.
- `filiations`: what each paper says, for someone who has died, when at least one says `natural` or `illegitimate`.
- `godparents`, and `godchildren` who are outside the tree.
- `details`: the occupation, when nobody wrote one and `occupationNames` in `recorded-facts-texts.ts` has today's word for it.
- `parentageProof`: `document`, when one paper names the person and both parents, and only the family told it before.

A probable match, or a document that is only a clue, counts only when `factSources` of the person already names that document. The result is then `probable`. `people` of a document has everyone that its record matches for certain. Write there only who the paper is about without saying the name.

The index in the Drive lists everyone each document cites, with the role, from the same records.

### Parts that load later

The first screen loads the tree, the person panel, the search, the filters, the menu, the lists of the header, and the notifications. Every other window, the map, the menu of the long press, and the dates of today in the bell are in `source/client/app/page-parts.ts`. Each one is a separate script. The page loads them one after the other, in the background, right after the first screen. A guest skips the windows of the family.

The drawings of the fan, the family, and the generations come in `source/client/views/start-view-drawings.tsx`, in the same way. A tap that comes before the script waits for it, and the page says so when it takes long. An address that opens a window, or the map, loads its script with the first screen. A new window goes in that list, and never as an import of `page.ts`.

A failure shows a notice with a button. The button asks for the script again. When the script is gone because a new version was published, the page opens the new version at the same window. An open page keeps the scripts that it already loaded, so a publication does not affect it.

`main.ts` waits for those scripts, so no other script may import it. `vite.config.ts` keeps it apart from the rest of the first screen for that reason.

The build fails when the scripts of the first screen, together, pass the limit in `builtSizeLimits` of `toolkit.config.json`. The tree is the first screen and React draws it, so React, close to 64 KB, loads with it. That is why the limit went from 125 to 195 KB. It does not go up again.

### Pictures of a document

`source/client/scenes/documents/picture-worker.ts` decodes the sheets away from the page, because a large sheet decoded in the page stops it. The worker also sends smaller sizes of each sheet, and the reader draws the smallest one that is still sharp. The reading starts with the first sheet, and waits for a later one only if it gets there first. A browser without the worker decodes in the page.

The reading goes at 0.5x, 1x, or 2x, and the device remembers the choice. At 1x a line takes about as long as somebody who reads it aloud. The voice of the device reads at the same speed, and only after a touch, because iPhones refuse a voice that starts alone.

While it speaks, the voice leads: each word it reaches moves the picture and the text (`voice-pace.ts`), and a voice that does not tell its words moves them phrase by phrase.

The text never leaves the device, so only a voice installed in it is used. Safari and every browser of the iPhone speak only with voices of the device, and since iOS 26.3 they load the list of voices late, so there the page asks for Brazilian Portuguese and lets the system choose the voice.

Elsewhere the page chooses a local voice from the list. When there is none in Portuguese, or none answers in six seconds, the page says so.

On an iPhone or iPad, a touch on the listen button also shows the steps for a silent device (`voice-help.ts`), because its silent mode mutes the voice and no page can read that switch. The steps open by themselves until the person folds them, and the device remembers it.

### Speed limits

`pnpm run check:speed` opens the built page in Chrome as a phone with a processor four times slower. It opens every limb, drags and zooms the tree, and changes the theme, more than once. It fails when the best round passes a limit of `source/checks/speed-rules.ts`. The build job of CI runs it, and skips it when the family file is closed.

The time limits are loose because the machines of CI vary, so the count of page parts for each card is the strictest one. `canopy-foliage.test.ts` holds the parts of the leaves too, with an invented family.

A limit goes up only on purpose, with the reason in the pull request.

### Long lists

A list that grows with the family draws one page of rows and adds the next one as its end comes near. `source/client/windows/growing-list.ts` does it, and each window gives it the sections of the list with a function for each row, so a row costs nothing until it is drawn. A search or a filter looks at the data, never at the rows on the screen.

The archive, the people, the questions, the stories, the discoveries, the dates, the timeline, the search at the top, and the lists of names use it. A new list with a row for each person or document uses it too.

A title that stays at the top while its section scrolls has the class `question-section-title`, which gives it a colored band over the whole width.

## Worker

The Worker is `raizes`, at `https://raizes.espacocriativo.workers.dev`. `wrangler.json` names its entry, `source/infrastructure/worker.ts`, the `dist` folder, and the Workers KV namespace bound as `SUGESTOES`.

| Route                                 | Who                | What it does                                              |
| ------------------------------------- | ------------------ | --------------------------------------------------------- |
| `DELETE /api/person-photos/<id>`      | That person        | Removes the photo of a person                             |
| `DELETE /api/site-failures/<id>`      | Owner              | Takes a failure out of the list                           |
| `DELETE /api/sugestoes/<id>`          | Administrator      | Deletes a suggestion, its answers, and its files          |
| `GET /api/anexos/<id>`                | Administrator      | Downloads a file sent with a suggestion                   |
| `GET /api/backups`                    | Owner              | Lists the backups, the newest first                       |
| `GET /api/document-pictures/<id>/<n>` | Family             | Sends a sheet of a document that was added in the page    |
| `GET /api/documents`                  | Family             | Sends the reserved documents that the visitor may open    |
| `GET /api/email-news`                 | Signed in          | Says whether the e-mail summary is available and on       |
| `GET /api/notifications`              | Signed in          | Lists the notifications of the visitor and which are read |
| `GET /api/own-suggestions`            | Signed in          | Lists what the visitor sent, with the answers             |
| `GET /api/person-photos`              | Signed in          | Lists who has a photo, with the version of each one       |
| `GET /api/person-photos/<id>`         | Signed in          | Sends the photo of a person                               |
| `GET /api/recollections`              | Family             | Lists the questions closed for the visitor                |
| `GET /api/research`                   | Administrator      | Lists what was found and waits for the tree               |
| `GET /api/site-failures`              | Owner              | Lists what broke in the site, the latest first            |
| `GET /api/sugestoes`                  | Administrator      | Lists the suggestions, the newest first                   |
| `GET /api/tree-changes`               | Signed in          | Lists the changes that are in the tree                    |
| `GET /api/tree-history`               | Administrator      | Lists every change, also the undone ones                  |
| `GET /api/updates`                    | Family             | Lists the news about the branches of the visitor          |
| `GET /api/week-summary`               | Owner              | Sends what happened in the last closed week               |
| `GET /calendar.ics?token=<token>`     | Whoever has it     | Sends the family dates to a calendar, without a sign-in   |
| `PATCH /api/calendar-link`            | Family             | Adds who died to the calendar of the visitor, or not      |
| `PATCH /api/sugestoes/<id>`           | Administrator      | Answers a suggestion, or asks who sent it                 |
| `PATCH /api/tree-changes/<id>`        | Administrator      | Undoes a change, or puts it back                          |
| `POST /api/anexos`                    | Signed in, limited | Stores a photo or a PDF of up to 10 MB                    |
| `POST /api/backups`                   | Owner              | Makes a backup now                                        |
| `POST /api/backups/<name>`            | Owner              | Puts the site back to a backup                            |
| `POST /api/calendar-link`             | Family             | Sends the calendar link of the visitor, or makes one      |
| `POST /api/email-news`                | Signed in          | Turns the e-mail summary of the visitor on or off         |
| `POST /api/email-news/test`           | Owner              | Sends a test of the summary to the owner                  |
| `POST /api/notifications/read`        | Signed in          | Marks a notification as read or unread                    |
| `POST /api/notifications/read-all`    | Signed in          | Marks the listed notifications as read                    |
| `POST /api/own-suggestions/<id>`      | Signed in, limited | Replies to the question about a suggestion                |
| `POST /api/recollections`             | Family             | Stores that the visitor does not know, or not now         |
| `POST /api/research/<question>`       | Administrator      | Stores what was found for a question                      |
| `POST /api/site-failures`             | Signed in, limited | Reports something that broke in the page                  |
| `POST /api/sugestoes`                 | Signed in, limited | Stores a suggestion, at most 10 in ten minutes            |
| `POST /api/tree-changes`              | Administrator      | Changes the tree, also from an approved suggestion        |
| `PUT /api/document-pictures/<id>/<n>` | Owner              | Stores that sheet, at most 60 in ten minutes              |
| `PUT /api/documents/<id>`             | Owner              | Reserves a document, or opens it to the family            |
| `PUT /api/person-photos/<id>`         | That person        | Stores the photo of a person, at most 40 in ten minutes   |

The owner is an e-mail of `ACCESS_ADMINISTRATORS`.

## Suggestions and notifications

An administrator reviews the suggestions in the page, and whoever sent one follows it there. Approving one opens the person with the words of the suggestion already in the form, and saving puts the change in the tree and answers the sender. An administrator can also approve without a change. The suggestion then waits, and the administrator puts it in the tree later or marks it as added.

The bell shows these kinds of news:

- What changed in the tree, from the optional `updates` list of `data/family.json`. Each update has an `id`, a `createdAt`, and a `title`, and may have a `detail`, a `subject` to open, and the `authorId` of the person who should not see it as news. The `kind` of a subject is `document`, `hypothesis`, or `person`, and its `id` names which one. The build adds the notices about [levels that changed](#when-a-level-changes).
- Suggestions, answers, questions, and replies, which the Worker reads from Workers KV. Nobody is notified of what they did.
- The dates of today that are worth remembering, which the page reads from the tree. [Family dates](#family-dates) says which ones.
- For the owner, the summary of the week. [Summary of the week](#summary-of-the-week) says what it holds.

Workers KV has no transactions, and the last write to a key wins. So two people never write the same key: each answer is a new key, `suggestion-event:<suggestion>:<moment>:<id>`, the last event gives the status, and each read mark is a new key of one e-mail, one moment, and one notification, where the latest choice counts, even when it arrives first.

Marking all as read is also a new key, with everything read until that moment, and it deletes the older keys it replaces. The page counts the moment of each choice by the clock of the server. This keeps every change without a Durable Object or a database.

The page asks for news when it opens, when the visitor opens the bell or comes back to the page after a minute, and every 15 minutes while it is on the screen. A change takes up to about a minute to reach every location.

### Lists of keys

The Workers Free plan allows 1,000 lists of keys in a day for the whole account, and 100,000 reads. So `source/infrastructure/key-summaries.ts` sits between the Worker and Workers KV, and `source/infrastructure/request-memory.ts` keeps what one request read until it writes, never for the next request. Most lists become two reads:

- `key-summary:<prefix>` keeps the names and the metadata of the keys of one prefix. It only repeats what a list gives, so losing it loses nothing.
- `key-change:<prefix>` holds a random value and a moment. The Worker writes it before it writes or deletes a key of that prefix, at most once a minute in each instance.

A summary counts only while it names the current value of `key-change:`. When two people write at once, each record is still its own key, and whichever value stays there is a new one, so the next request lists the keys again. A list made less than five minutes after a change is used once and not kept, because a key may still be on its way. Every summary is made again after six hours, in case a key was changed outside the Worker, such as in the Cloudflare dashboard.

The code keeps calling `delete`, `list`, and `put` as before. A prefix that the page asks for often goes in `sharedPrefixes`, or in `personalPrefixes` when an e-mail follows it. `calendar-link:` stays out, because taking an access away must find every link at that moment. The Cache API does not work on a `workers.dev` address, so the Worker does not use it.

## Tree changes

`data/family.json` stays the base of the tree. What an administrator changes in the page is a list of changes in Workers KV, and the page applies them over the built family when it opens. So a change shows up without a build, nothing about the family enters this repository, and every part of the page reads the changed family: the views, the map, the questions, the bell, and the book.

- A change edits a person, adds a relative, adds a document, or takes a hypothesis out of the list. Only the owner adds a document. Undoing one and putting it back are new changes, so the history keeps every step, with who made it and when.
- Each change is a new key, `tree-change:<id>`, that is never written again. The key `tree-changes` holds all of them for a quick read. Each read adds the separate keys that it lacks, and each save and each visit to the history rebuild it, so two saves at the same time lose nothing.
- An edit also keeps the value that `data/family.json` had at that moment. When the file has another value later, the file wins and that part of the edit stops counting. The same holds for each note. The form knows a rewritten note by the words that it keeps, or because it is the only one that changed.
- A guest never receives the list. The Worker applies the changes, reduces the family with `source/client/guest/guest-family.ts`, and keeps that page in `guest-family:<digest>` for 30 days. When it cannot do so, it answers with an error instead of the whole family.

### Discarding a probable link

`Descartar parentesco` in the person sheet, or `?unlink=<id>`, takes out a probable link to a parent or a sibling. The window shows who would leave before anything changes, and asks for the reason. It is one more change in the list, of the kind `link`, so the history shows it with the reason and undoes it.

- The change keeps only the link: `personId`, `reason`, and `relativeIds`. Nobody is marked. `source/client/family/family-reach.ts` works out who leaves: everyone who had a way to `startPersonId` and lost it.
- Someone who is still a relative by another line stays. Someone who is only the spouse or the parent of a person who stays also stays, but their own ancestors, siblings, and other spouses leave.
- `source/client/family/family-without.ts` takes who left out of every list of the family, with the documents, hypotheses, and discoveries that were only about them. So every view, count, and export follows without a check of its own. A godparent who left stays as a written name.
- The link stops being discarded when `data/family.json` proves it.
- Written texts, such as a note or a story of someone else that names a person who left, do not change.

The build refuses `data/family.json` when someone in it has no way to `startPersonId`. A discarded link lives only in the changes, so it never causes that.

Someone who brings the changes into `data/family.json` keeps the `id` of each person who was added in the page, `added-<uuid>`. The added person in the file then takes the place of the change, and nobody appears twice.

Files sent with a suggestion do not enter the archive on their own. A new city shows up in the person and stays off the map until `places` has its position.

## Tree watch

Every day at 9:00 UTC, 6 in the morning for the family, the cron trigger of `wrangler.json` runs `checkTree` in `source/infrastructure/tree-alerts.ts`. It applies the changes made in the page over the built tree and looks for what cannot be right. The rules are in `source/client/tree-watch/`:

- A parent is too young or too old, or died before the birth.
- A marriage comes too early, a life is too long, or the facts of a person are out of order.
- Siblings were born a few months apart, a couple has two marriage dates, or a person looks repeated.
- The document of a baptism, a birth, a marriage, or a death tells another date or age.

It warns little on purpose. An approximate date counts as a range, a date before or after a limit stays open, and a pair of facts is only odd when no date inside the ranges makes sense. A case that a note of the person explains is left out.

Nothing changes in the tree by itself. An administrator who edits records reads the warnings in their own window (`?alerts`), which shows both facts side by side, and the bell has one line for each day with something new. The owner sees every warning, and another administrator only the ones about their own branches.

- `tree-alerts` in Workers KV holds the open warnings, with the moment each one was found, and a digest of what was checked. Without a new build or a new change, the check stops there, because the Workers Free plan gives little processor time to each run.
- `tree-alert-settled:<id>` marks a warning as right, and deleting it brings the warning back. The `id` comes from the people and the dates, so a new date is a new warning.
- The build writes `dist/tree-watch.json`, a small copy of the tree with only what the rules read. The Worker answers 404 to anyone who asks for it.

The check, the first backup, and the e-mail summary run at different hours, because the Workers Free plan limits the processor time of each run. They share one cron trigger, because it also limits how many triggers an account has.

### Documents to review

The owner opens "Conferir documento" in the menu (`?proposal`) and chooses a file with a document that was already read. The site calls no reading service: the file is made outside it. Nothing is stored until the owner approves, and a file that breaks a rule below does not open, with the reason on the screen.

| Field      | Content                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `changes`  | Each one has `change`, in the format of a tree change, the `quote` that proves it, and `isDoubtful`  |
| `document` | A document in the format of `data/family.json`, with its `record`. The `id` is `added-<hexadecimal>` |
| `doubts`   | Each one has an `id` and a `question`. The text has `[?<id>]` in the place that could not be read    |
| `pictures` | One data address for each sheet, WebP or JPEG, at most 8 MB                                          |
| `version`  | `1`                                                                                                  |

- Each quote and each cited name must be in the transcription, which is how the page finds its place in the picture.
- A change without `isDoubtful: false` starts unchecked. A change about a new person waits until that person is approved.
- A doubt without an answer stays as unread in the text and in `unread` of the record. Nothing fills it in.
- The pictures go first, to `document-picture:<id>/<n>`, and then the document and each change. A failure in the middle keeps what was sent, and trying again repeats nothing.
- A document starts reserved unless the file says `isReserved: false`. Whoever cannot open it receives it with a lock and without its words, and a guest never receives it.
- The Drive copy does not have these documents until someone brings them into `data/family.json`, with the same `id`.

## E-mail summary

The cron trigger of `wrangler.json` runs the `scheduled` handler of the Worker three times a day, for the [backups](#backups). The run of Sunday at 12:00 UTC, 9 in the morning for the family, also sends each relative, except the owner, a summary of what they have not read or been told yet, from the last 30 days, and sends nothing to whoever has no news. Guests never receive it. Previews run no cron trigger.

The summary is off until both of these are set in Cloudflare, and then a row appears in the panel of the bell:

| Name                 | Kind     | Value                                                       |
| -------------------- | -------- | ----------------------------------------------------------- |
| `EMAIL_APP_PASSWORD` | Secret   | An app password of the Gmail account that sends the summary |
| `EMAIL_SENDER`       | Variable | The address of that Gmail account                           |

The site has no domain of its own, and Cloudflare sends e-mail only from a domain of the account. So the Worker signs in to `smtp.gmail.com` on port 465 and sends one letter to each person. An app password opens the whole mailbox, so use an account made only for this. Google cancels the app password when the password of the account changes. To turn the summary off for everyone, delete the secret.

In that row, each person turns their own summary on or off, and every letter links to it. The owner can also send a test to their own address, which nobody else receives and which counts as told to nobody.

A letter leaves the protection of the sign-in, so it says little:

- The build writes `dist/email-news.json` from the `updates` list, with the title of an update only when it is not about someone alive and names nobody alive or outside the tree. The letter counts the others, and also the changes made in the page.
- Suggestions, answers, and questions are only counted, without a name or a message.

What each person was told is one key, `email-news-told:<email>`, written after the letter is accepted. If one letter fails, the others still go, and that person gets the same news in the next summary. The Workers Free plan allows 50 outside connections in one run, one for each letter.

## Backups

What people do in the site lives only in Workers KV. Each day the Worker copies it to the private R2 bucket bound as `BACKUPS`. The family file, the documents, and their pictures are not in it, because this repository keeps them.

- The cron trigger runs at 6:00, 9:00, and 12:00 UTC. The first run makes the backup of the day, and the others only try again when it is missing. One expression with three hours counts as one cron trigger, and the free plan has few of them for the whole account. A backup lists Workers KV once for each 1,000 keys and reads each text once. A run that finds the backup of the day only looks at the bucket.
- `copies/<day>.json` holds the keys, the texts, and the metadata. Photos and attachments go to `files/<month>/`, once in each month, so a month never depends on another one. A backup is written only after all of its files, so an incomplete one never appears in the list.
- A run copies up to 200 new files and a restore makes up to 250 changes, because the free plan allows 1,000 operations in one run. The next run, or the next press, continues from there.
- `KEPT_MONTH_COUNT` says how many months before the current one stay. Something deleted in the site stays in the backups until then.
- `source/infrastructure/backups/key-rules.ts` says what each kind of key is: a text, a file, or something to leave out. The rate limits and the page of the guest pass by themselves, and the last visits stay out so that nobody can build a history of who came when. A new `KeyPrefix` does not compile without a rule there. A value that is not text must be `FILE`.

The owner sees the list in the window `?backups`, makes a backup there at any time, and restores one. A restore puts back what was deleted or changed since then, and deletes what came later. Whoever lost the access since then gets it back. Before it changes anything, the Worker makes a backup of that moment, so a restore can be undone the same way.

When the backup of the day is missing after the last run, the Worker writes to the owner, if the [e-mail summary](#e-mail-summary) is set up. The bell of the owner also shows it. The bell looks at the date of the newest backup, so it tells even when the schedule did not run at all.

The bucket is in the same Cloudflare account as the site, so it does not protect against the loss of that account. Without the bucket, as in the previews, the window says that the backups are not set up, and nothing else changes.

## Failures of the site

When something breaks on a device, or in the Worker, the owner finds out without anyone telling them. The window `?failures` lists each failure, and the bell tells about a new one. Nobody else receives either: the Worker refuses them, also to a branch administrator.

The page watches the errors that nothing caught and what `ignoreFailure` receives. A lost connection, a permission that was denied, and a canceled action are not failures. Whoever was using the site sees a short notice with a button that loads the page again at the same address. When the page does not even start, `start-failure.html` covers it. `source/client/page/failure-start.ts` does the same from inside the page when the script itself does not run.

A report has only what helps to fix it:

- the name of the error, and its message only when it starts with words of the browser or of Workers KV that `source/infrastructure/failure-words.ts` lists, because any other message may hold family data
- up to three places in the built scripts, as file, line, and column
- the view or the window that was open, without its value, or the start of the API path
- the commit of the build, from `WORKERS_CI_COMMIT_SHA` or from Git
- the kind of device and the browser, which the Worker reads from the request, and the time

It has no name, e-mail, typed text, or address of the page. The Worker checks each field again and drops what it does not know, so a forged report cannot store anything else.

Equal failures are one key, `site-failure:<digest>`, with a count, the first time, and the last time. The key goes away 30 days after the last time, or when the owner says it is fixed. If it comes back after that, the bell tells about it again. Workers KV has no transactions, so two reports at the same instant may count as one.

The Workers Free plan allows 1,000 writes in a day, and each report uses up to three. So the Worker takes at most 10 reports a day from one network address, 20 from itself, and 80 in all, and refuses a report over 2 kB. `site-failure-limit:<day>` keeps those counts for two days, under a digest that changes every day. A page sends each failure once, and at most five. The Worker stores a repeated failure of its own once every ten minutes in each instance.

A request that Cloudflare stops before the Worker answers, such as one over the processor limit, does not enter the list. It is in the metrics of the Worker in Cloudflare.

## Summary of the week

The owner has a window with what happened in the week that ended on the last Sunday at 12:00 UTC: the suggestions that wait for them, what broke in the site, what looks strange in the tree, and what entered the tree. It opens from the menu, at `?week-summary`, and the bell tells when a new one is ready. Only the owner receives it, and the Worker refuses anyone else. The part about what looks strange only shows when it has something to tell.

Nothing is stored. `week-summary.ts` counts the week again on each visit from the moments of what is already kept, so the window works without the cron trigger and without e-mail. The suggestions that wait are the exception: the window shows all of them as they are now.

The letter of Sunday to the owner is this same summary, in place of the one for relatives, and it follows the same rules: no name of anyone alive, and only counts for the suggestions. A week with nothing to tell sends no letter and no notice.

`noticeReaders`, in `week-notices.ts`, lists where the warnings of each part come from. A new source is a function that returns notices with `firstAt`, `lastAt`, a `title`, and `isPrivate` when the letter must not carry that title.

## Family dates

The dates window joins the birthdays of whoever is alive with the births, marriages, baptisms, and deaths of the ancestors, which `timeline-facts.ts` reads from the people of the tree. Only a full date enters.

A date is proven when `baptismProof`, `birthProof`, `deathProof`, or `marriageProof` is `certificate`, `document`, or `original`. Any other date shows a mark and never counts as a date of today. The menu counts the birthdays and the proven dates of today, without the deaths.

A date of today is one sentence with the kinship of the reader, from `date-sentences.ts`, and the bell uses the same one. A touch on any date opens its details in place, from `date-details.ts`: what happened, the age, the place, the parents, and the documents of `factSources`, only when they exist, and then a button for each person. Nothing here goes straight to a person.

The bell tells few dates, so it stays worth opening, and `date-notices.ts` picks them:

- The birthday of whoever is alive.
- The birth, the marriage, and the death of whoever has died, in the years that end in zero up to 100 and every 50 years after that. A marriage enters only when both have died, and a baptism never does.
- The first year of a death. Every death is told as a memory, never as a celebration.

Each notice carries the kinship of the reader and says when the date is only probable. It reaches the relatives of the same branch and the owner, like the other news, and never a guest. Nothing is stored except the read mark: the notice exists while the day lasts in Brazil, whatever the clock of the device says.

The window, the filters, and the list keep their size and place with every filter, so nothing moves under the finger.

## The paths of the first visit

The opening film ends on the paths of the visitor: the tree, the best stories, and the documents. Skipping the film, or pressing Escape, stops there too. `opening-paths.ts` opens the stories and the archive, and closing either one brings the paths back, unless the visitor went to a person or to another window. Only the tree ends the first visit, so the tour waits for it.

`Início` in the menu opens the paths again without the film. From the second visit on, the page opens straight on the tree.

## The tour of the first visit

`source/client/tour` darkens the page and lights one place at a time: the card of the visitor, a relative, and the button that suggests or edits. A visitor whose tree is not their own starts at the search instead, and a guest gets no step about suggestions. Each step names its element in `tour-steps.ts`, and the light follows that element on every frame, so a change of layout needs no change there.

The tour opens by itself once for each e-mail, after the opening film, and never over an address that opens a window, a person, or another view. `POST /api/tour` stores that under `tour-seen:` in Workers KV, and the device remembers it too. The menu shows the opening film again and then the tour, which waits until the visitor chooses the tree. `?opening` and `?tour` open each one alone. Its script and its style load apart from the first screen.

An address of another view skips the opening film too, and the next visit to the tree shows both.

## Menu

The menu has few items, in groups of more than one, and a window that only complements another opens from inside it:

- The kinship of two people opens from the people window, takes its place, and goes back to the same list.
- The timeline opens over the dates window, and closing it returns there. `root-drawing.ts` draws its root in stretches of ten years, and a list that grows only adds stretches.
- The journey opens from the map, because both tell where the family lived. It starts over each time it opens, and when the visitor leaves the page at its end with no place chosen. With less motion it opens at the end, and `Ver de novo` shows each stop as a still picture.
- The list of sent suggestions has the button that starts a new one.

Each of them keeps its own address, so an old link still opens it.

## 3D tree

`?view=3d` is a view of the page, beside the fan and the map, and its script loads only when someone opens it. `person` is who the camera is close to, and `details` opens the sheet over the tree. The old `?tree-3d=<person>` still opens it. The filters of branch and confirmation take the faces out and keep the limbs, and the view frees its canvas when another one opens. A device without WebGL 2 goes back to the canopy, with a notice that says why.

## Calendar

The window `?calendar`, which the dates window opens, puts the birthdays in the calendar of the phone or of the computer. Each relative has one secret link, `/calendar.ics?token=<token>`. The calendar reads it again from time to time, so a new person, a changed date, or a death reaches it without a new subscription. A guest has no link.

The living appear with only the name and the day, and nothing tells the year or the age. Someone alive without a known day stays out. With the choice about who died, the same link also has the births and deaths of the dead that have a full date, with the year and with the same mark as the dates window when no document proves them.

A calendar cannot sign in, so this is the only path that answers without Cloudflare Access. `source/infrastructure/calendar-feed.ts` handles it before everything else:

- The token has 256 random bits. The key in Workers KV, `calendar-link:<digest>`, holds only its digest, and the value holds the token, to show the same link again.
- Each reading checks that the e-mail of the link still enters as family. Losing the access or becoming a guest also deletes the link, so it does not come back with the access.
- The owner cancels a link in the access window. It stops in about a minute. That person can make a new one, with another address, while they have access.
- A wrong, canceled, or missing token gets the same empty 404. A failure gets an empty 503, so the calendar keeps what it has. No answer and no log line of the Worker has the token. Workers Logs hides the value of a parameter whose name contains `token`, so keep that name.
- The build writes `calendar-family.json` with the people and without notes, documents, and sources, so a reading does not parse the whole family. Nobody can open that file.

Each calendar decides when to read again, and the page says that a change may take a day or more. Google adds a calendar by address only on a computer, and Outlook may take more than 24 hours. The links of Google and Outlook that open with the address filled in are not documented by them.

### Opening the path in Cloudflare

Until this is done, the calendar receives the sign-in page and refuses the link. Do it only after the deploy, because an older Worker has no answer for that path.

1. In the Cloudflare dashboard, open Zero Trust, Access controls, Applications, and edit the application of the site.
2. In Destinations, under Public path overrides, select Manage public paths.
3. For the hostname of the site, enter `/calendar.ics`, select Add path pattern, then Apply, and save the application.
4. In a private window, open `/calendar.ics`, which must give an empty page with 404, and `/`, which must still ask for the sign-in.

Never use a wildcard there. When the application has no such option, because it covers the Worker and not a hostname, create a self-hosted application for the hostname with the path `calendar.ics` and one policy, with the action Bypass and the rule Everyone. A rule for a path wins over the one of the Worker.

An open path also lets anyone spend the daily requests of the free plan. If that happens, remove the pattern.

## Finding the way in the tree

The views that draw the tree with cards or lines share these parts. None of them writes anything in the address.

- A band behind each generation has its name in a column of its own, so no text covers a card. Up close, the column is narrow and also has the years of birth of the people drawn in the band, or of baptism when the birth has no year. From afar it has only the names, and the whole tree fits beside it.
- A small map of the tree shows which part is on the screen, and a press on it goes there. On a phone it appears while the tree moves and leaves shortly after. It never appears while the whole tree fits on the screen.
- A change of the filters keeps the limbs and the place of the screen as they were, also when it is undone. Only a search, such as a surname, opens the limbs on the way to who it finds, and a wider reach opens what was closed.
- One button opens every limb, and closes them once they are all open. Closing stops at the generations that are always open. The button that frames the tree changes only the zoom. On a narrow phone the zoom buttons leave, because two fingers do the same.
- A couple stands side by side with a sign, and siblings stand apart, joined by the line above them. In the canopy a short line joins their cards, so no couple touches. `couple-gap.ts` tells the distance, and `itemGaps` in `canopy-measures.ts` keeps siblings further apart than a couple.
- `source/client/family/union-kind.ts` picks the sign. Joined rings mean a marriage, also after a death. A separated couple has the same rings with a word below, and the cards leave room for it. A plain dash means that the file has no marriage, as for companions and for parents without a relationship. The word explains itself, and the legend explains the others.
- Two parents without a relationship get no sign, no frame, and some distance when one of them has a spouse on the tree, so only the married two look like a couple.
- A tap on a link, in the canopy or in the lines, opens `?kinship=` with its two people. `touched-link.ts` looks a few pixels around the finger, and a card or a button always wins. The window tells the relation, the way between them with the probable links dashed, and what proves it, from `pair-proof.ts`: how a parent is known, the marriage, and the documents that cite both or that both have as a source.
- In that window, a couple of relatives gets a purple note from `kin-note.ts`, with of whom both descend, for any degree, and with the sentence on the license of the Church when a record of both tells of one.
- The parents of someone are always drawn as a couple, also without a relationship in the file. The sign always stays between the two, at the height of the circles, side by side or apart. Only when someone stands between them does it go below each card. It never goes next to the child.
- A couple with a common ancestor gets a double line in purple, because red reads as an error, and its sign takes the same color. `source/client/family/kin-couples.ts` computes it from the parents. A probable link on the way to the ancestor dashes the line. The tree draws it up to cousins of the third degree, and the window that opens from the link tells any kinship. The panel does not repeat it. A guest sees it only when both have died.
- Children of one mother with the same whole date of birth are twins. `source/client/family/twins.ts` finds them, and nothing in the file says so. They stand together, their lines open from one point, and the card and the panel have the word, by sex and by how many they are. A twin without a birthplace takes the one of the other as certain, and the panel tells where it came from. A guest sees it only when both have died.
- A flag on the card tells the state of birth in Brazil, or the country. `source/client/family/birth-origin.ts` reads it from the entries of `places` with the fact `birth`, or with a label that names an origin. Two births in different countries give no flag. A probable birth, or only a baptism, gives a dashed flag.
- A small badge marks who entered the tree since the last visit of each person. The Worker keeps who someone already knows among the read marks of the bell, as `known-<person>`, so the badge is the same on every device. The first visit marks everyone as known and shows no badge. Opening the sheet of a person takes the badge away, and so does marking all the news as read.
- A newcomer inside a closed limb puts a dot on the button that leads there by the shortest way, unless the filters hide that person. `known-items.ts` decides who is new, and `newcomers.ts` draws the badge. A guest has no read marks, so no badge.
- A new country needs its name in `origin-texts.ts` and its drawing in `card-flag.ts`. A state without a drawing there keeps the flag of Brazil with its code. The legend shows one flag, on its example card.
- `source/client/tree/camera.ts` moves the tree. The zoom stretches what is already drawn, and the tree is drawn sharp again once the fingers stop. `leaf-merging.ts` joins the leaves of a large tree in a few paths, and only the limbs on the screen grow when every limb opens.
- `nearby-parts.ts` keeps drawn only what is on the screen or up to one screen away, so the cost of moving the tree follows the size of the screen and not the number of people. Everything that the tree draws has its place in the scene that `canopy-scene.ts` computes, and a new kind of part needs it too. A card that rests keeps its box, its label, and its place in the order of the keyboard. With the whole tree on the screen, nothing rests.
- `canopy-world.tsx` draws the inside of a card and the leaves only when they first come near the screen, so a page that opens does not prepare people whom nobody sees. Code that reads the inside of a card cannot count on a card that is far away.
- The places in the tree are written in `rem`, and the camera divides its zoom by the size of the text of the page, so a larger text keeps every card in proportion and only starts the tree closer.
- The inks of the drawing are variables of `tokens.css`, so a change of theme draws nothing again, except the fan. Every transition waits while the theme changes. `theme.ts` stores a theme only when a person chooses one in the appearance window, so the page follows the device until then.
- A window drawn with React leaves the page when it closes, so a closed list does not slow the page. A window that keeps something between two openings, such as the finished book, keeps it outside its drawing.

A guest receives no place of anyone alive, so no flag either.

## Search

One field finds people and documents, so nobody has to choose where to look. `source/client/controls/top-search.ts` lists the people, and `source/client/search` lists the documents, in a script that loads after the first screen.

The search reads the transcription, then the text in the Portuguese of today, then the summary, then the title, and shows the first one that has the words.

A word matches from its start, in any case and without accents. Words shorter than three letters do not count, and the others must be within twelve words of each other. `old-spelling.ts` brings the old spelling and the one of today to the same form, such as `baptismo` and `batismo`. A new rule goes there only when it does not join two words of today.

A result opens the reader at the line it found, with the word marked in the text. When the summary has no link to a line, the reader shows the page of the document. The search of the archive uses the same texts.

The search runs on the device, over the family that the server sent. A reserved document arrives without its texts, and the search skips it and leaves it out of the count, also under "Ver como". A guest finds only the documents that a guest receives.

## Marriages

`relationships` of a person in `data/family.json` holds everyone the person had a relationship with, in order. The `kind` of each one is `companion`, `former-spouse`, or `spouse`. The data does not say who is the husband and who is the wife: the page picks the word from `sex` when it writes it, and the GEDCOM file does the same with `HUSB` and `WIFE`. Each one names the other person in one of two ways:

- With a `partnerId`, someone of the tree. The date and the place stay in `marriage` of the couple.
- With a `name`, someone who has no page and no card in the tree. It may have a `date`, a `place`, and a `proof`, and a `probable` one says so next to the year.

Both may have an `end`, a `note`, the `otherChildren` who are not in the tree, `isChildless` when that is known, and the `documentIds` of the records to open.

Someone with more than one marriage has them all in the person sheet, each with its date, how it ended, and its children. The book, the stories, and the GEDCOM file tell the same. `source/client/family/marriages.ts` builds that list.

Without an `end`, the site tells a separation from `former-spouse` and a death only when the dates say who died first. The marriages follow their years when every year is known, and the order of the file when one is missing.

A guest gets only the `kind` and the `partnerId` of the relationships of someone who is alive or whose partner is alive, and the same when a text of the list names someone alive. A separation from someone alive reaches the guest as `spouse`. `source/client/guest/guest-family.ts` cuts them on the server, and `hasClosedMarriages` keeps the page from building the list from the partners that are left.

`ownerIds` of a document lists the people it is about. A marriage record has both people of the couple, the man first when there is one.

When someone in the tree told a fact, `birth`, `death`, and `sources` name them as `{person:<id>}`, never with the name. `source/client/family/person-tokens.ts` writes the full name when the file is read, and the build refuses an identifier that is not in the tree. The person sheet turns that name into a link, except when two people have the same full name.

## Sources

A source of the person sheet opens what it names:

- A document of the site is `{document:<id>}` in `sources`. The page writes the title and the year of the document, so the text never differs from it, and opens the document. The build refuses an unknown identifier, two documents with the same title and year, and a source that repeats a title as plain text.
- A page outside the site is a plain text in `sources`, and `sourcePages` of the family has the same text with its `address`.
- A text with neither stays a text.

`factSources` of a person has the sources of each date, by the name of the fact, such as `birth` or `baptism`. Each one is the identifier of a document or an address. With one source, the words in parentheses after the date are the link. An edit on the site that changes the text of a fact drops its sources, because they may not tell the new text.

A guest gets the text of a source, but no link to a document or an address that is closed to them.

## Godparents

`godparents` of a person lists their godparents, and `godchildren` lists only the godchildren who are not in the tree: the page finds the others from their `godparents`. Each one has a `personId`, for someone of the tree, or a `name`. It may have `isProbable`, `note`, and `spouse`, which is the name of who they were married to when the record says so. Use `personId` only when the record leaves no doubt about who the person is.

The person sheet, the edit form, the book, and the GEDCOM file show them. The GEDCOM file writes `ASSO` with `RELA Godparent` for someone of the tree and a note for the others. A guest gets no godparent who is alive.

Two godparents of the same baptism who are married to each other stay together, with one line under both names. The page finds it in `spouse` of either one, or in the relationships of the tree. When the spouse is not a godparent of that baptism, the line names the spouse. Never write this in `note`.

A godparent of the tree opens their own sheet. The name of anyone else opens the window `?godparent`, with every baptism where the same name appears, the godchildren, and the documents. The window says that the same name does not prove that it is the same person. When a paper proves it and the person is a relative, use `personId`.

The page finds them in `godparents` of each person and in the records of the documents, so nothing is written by hand. The value is the name without accents, particles, and old spellings, as in `?godparent=rui-sousa`. A name with one word, or that nobody could read whole, gets the baptism in the value too and never meets another one.

## Icons beside text

`source/client/styles/icon-text.css` has the only rule that puts an icon beside a text. It covers every link, button, label, and summary with an icon, and centers both. The `centeredIcons` setting of `toolkit.config.json` turns on the check of the toolkit, which refuses a style that changes the alignment of one of those elements, or that moves an icon by hand.

### Rows of buttons

`button-row.css` is the one rule for the buttons that end a window, a card, or a form, in `.sheet-foot` and `.button-row`. Buttons stay side by side when they fit, and wrap when they do not. The main button is always the last one in the page, so it is on the right, or alone at the bottom.

A question that deletes or replaces something puts `Cancelar` in that last place instead, so a tap by habit changes nothing. The keyboard and a screen reader follow the same order as the screen, because no style changes the order. To copy something that the page already shows, use an icon beside it.

### While something loads

`waitingHtml` of `source/client/windows/loading.ts` draws a branch that grows, with the words of what is coming. Every window that waits for the Worker uses it. The document reader, the book, and the comparison draw a branch or a leaf over the picture. It fades in only after a moment, so a quick answer shows no flash, and it stands still when the device asks for less motion. A failure takes its place, with `Tentar de novo`.

## Link confidence

The person sheet, the tree, and the fan say how sure each link between a person and their parents is. The level comes from `parentageProof` in `data/family.json`, or from `proof` when the first is missing, so it rises by itself when a proof enters. Nobody writes the level, and there is no percentage:

- Confirmed by a document: `certificate`, `document`, or `original`
- Confirmed by the family: `family`, for someone a relative knows or knew
- Very probable: `indexed`, or `probable` with the evidence `copy` or `match`
- Probable: `book`, or `probable` with the evidence `book` or `papers`

The sheet says nothing beside the parents when a document confirms them. Otherwise it shows the level and the note that starts with `Os pais`. In a probable link, that note tells why and ends with what is missing, in a sentence that starts with `Falta`. A probable place tells its reason in the field `reason`. The build refuses a probable link or place without a reason, and the form asks for it.

The last two levels have no proof yet. Each one has its own line, from long dashes to short ones, and its own name on the tree and in the filter. In a link whose proof is `probable`, `parentageEvidence` says what kind of evidence there is, and the level follows from it:

- `copy`: a paper of the time names the parents, but it was read only in a published copy, a summary, or an index
- `match`: the original paper has the full name of a father or a mother whom another record of the family already names, and at least two more facts agree, such as the parish, the godfather, or a date. The name alone is never enough, and a fact read only in a book does not count
- `papers`: papers of the time point to the parents without saying so
- `book`: only a book, a later study, or the tree of someone else says so

`parentageEvidence` holds for both parents. When one of them has stronger evidence, `strongerParent` names that parent and the evidence: `copy`, `document`, or `match`. With `document`, a paper names only that parent, and the link is confirmed. Where one level has to stand for both, the weakest decides. The build refuses a link without the [proof of its level](link-proofs.md). A link where only the name matches does not enter the tree: it stays as a clue in the questions.

The note about the parents opens with the same words as the level, as in `Os pais são muito prováveis.` The field stays when the link gets a document, without effect. The `?` beside the level in the sheet explains the whole scale, with the level of that person marked and the reason. The legend explains the lines.

### When a level changes

`data/family.json` keeps the level of every link in `knownLevels`, and each rise or fall in `levelChanges`, with the moment and the two levels. Both use `confirmed`, `probable`, and `very-probable`.

Nobody writes them. `pnpm run record:levels` compares the file with the levels it kept, adds what changed, and keeps the new ones. It takes the path of another file as an argument. The build refuses a file with a level that is not recorded, so run the command after any change to people or their proofs.

A new link is not a change, and neither is going from confirmed by the family to confirmed by a document. When only the way of writing a level changes, and not the level, write the new level in `knownLevels` before running the command, so nobody hears of a change that did not happen.

The site tells the change in these places:

- The bell, with one notice for each run of the command. Nobody writes that notice in `updates`.
- The sheet, which shows the last change of each parent while that level still holds.
- The window `?level-changes`, with every change by day, which opens from the notice and from the note on the levels.

A change of the proof made in the page appears in the same places, with the moment of that change. Guests see none of this.

### One parent, siblings, and the sheet

When the family confirms only one of two parents, `familyParent` has the id of that parent: the link to the other one stays probable, and only that link gets a dashed line.

Siblings without parents in the file may have `siblingProof`. When it is probable, the link between them is dashed, and a note that starts with `O parentesco com` tells why. The build refuses it without that note.

The sheet also lists what is still to confirm about a person, one in each row, with its state at the right: nobody knows it yet, it has no document, or it is only probable. `source/client/panel/to-confirm.ts` reads that from the data, so an item leaves by itself. It does not put the person in doubt.

The sheet opens with one line, `Parentesco`: the kinship with the visitor, the level of the whole way, and the probable links on it, two in sight and the others behind `Ver mais`. That way follows the fewest links without proof, and then the firmest ones. A line of its own and a small label mark every link without proof.

The edge of a card follows the weakest link on the way to that person: solid green when it is confirmed, dashed green when it is very probable, and dotted gray, on a faded card, when it is probable. In the lines, the circle keeps the color of the side of the family, except for a probable person. The legend explains both. The line and the rings of a couple take these colors from `union-level.ts`, and stay gray without a marriage in the file.

A guest does not see the level of a link whose child is alive.

A note tells only what no other field of the sheet shows. The build refuses a note that opens with a kinship to someone in the tree, because the sheet already lists parents, children, siblings, and marriages. It also refuses a label with a colon, such as `Certo:` or `Falta:`, in a note, a reason, a document summary, a hypothesis, or a discovery: a note is made of whole sentences.

Where to look for the next record does not go in the notes. `searchHint` of the person has it, and the window `?questions` and the prompt for the agent show it above the places they work out by themselves.

The years of a card follow one pattern in every view. Someone alive has the year of the birth and an open dash, as in "1969 –". Someone who has died always has a cross, and a year still to be found stays out: "1965 – † 2022", "~1805 – †", "† 2026".

With neither year, the card shows the oldest baptism, marriage, or document that names the person, such as "† Citado em 1796". `source/client/family/known-year.ts` reads that year, and leaves out the documents that are only a clue. A record with no picture on the site counts when `mentions` of the person has its `title` and `year`. It is not a fact of the life of the person, so the dates, the journey, and the GEDCOM file do not use it. A mention later than a child of the person is left out.

## Progress

The window `?progress` tells how much of the tree has proof, for each generation and for each side. `source/client/family/ancestor-proof.ts` counts it from the data, from the person linked to the email or chosen in "Ver como":

- The total of a generation is every place in it, such as 16 for the parents of the great-grandparents, and not only the people already found.
- A place takes the weakest link on its own way to the visitor, with the rule of `path-level.ts`. Only a way with a document in every link counts as proven. What the family tells and each level without proof have their own parts of the bar.
- Someone who is an ancestor through two lines fills two places, and each place follows its own way.
- A line stops at the first person whose parents are unknown or have no proof. That row opens the question about that person, and says how many ancestors wait for the same proof.
- For a guest, a generation with someone alive says only that it is reserved.

The column of the generations in the tree shows the same percentage under the name of each generation. A press on it opens the window at that generation, as in `?progress=7`. The number leaves when the tree starts at someone other than the visitor, and a guest sees none for a generation with someone alive. The old address `?questions=proof` still opens the window.

## Origins

The window `?origins` tells where the ancestors of the person at the base of the tree came from, by the places in the data. It is never about genetics or ethnicity, and nothing deduces an origin from a name, a place, or a condition. `source/client/family/ancestor-origins.ts` computes it:

- Each line goes up to the last known person, and each generation halves its weight, so a grandparent is worth 25%. The parts always add up to the whole.
- A line counts for the birthplace of that last person, or the baptism when no birthplace is known. Without either, it counts for the birthplace of the child on the same line, because the family was already there. It never goes further down: the line is then `Ainda não sabemos`, which has its own slice and its own list.
- Only links and places that the confirmation filter of the tree allows count. A probable place needs a level without proof.
- Someone who is an ancestor through two lines counts on both, and appears once in the list with the sum.
- For a guest, a line that ends in someone alive is only reserved.

The value of `origins` is the place on the screen, as in `?origins=brasil,pernambuco,recife`. A place that is not there opens the whole window. Each country keeps its own color in `tokens.css`, whatever its share, and the countries without one use the color of the others.

## Questions

The window `?questions` lists what the family still wants to find. Nobody writes that list: `source/client/questions` reads the tree and asks one question for each person who has died and has no parents, date, or place, or whose link has no proof. A question leaves the list when `data/family.json` gets the proof. People who are alive never enter. A hypothesis about nobody in the list is an item of its own.

A filter above the list keeps one kind of question and goes into the address as the value of the window, such as `?questions=parents`. `question-section.ts` lists the kinds.

Two more tabs hold the work of the research, for the family and never for a guest. `source/client/journal` draws both from two optional lists of `data/family.json`:

- `inquiries`, the requests made to archives and registries. Each one has its `steps` in order, and the last step decides its group: it needs our answer, waits, or is closed. A request without steps is an idea. `contacts` leaves the server only for the owner.
- `searches`, the diary. An entry says what came out (`outcome`), where (`place`), about whom, and, when known, with which `names` and `years`. The page groups the entries by day and folds those that found nothing.

A question shows the requests and searches about its people. The page asks `/api/research-journal` for both lists, so the built page does not hold them, and only the owner receives what was `asked` of the agent. The values `inquiries` and `journal` of the window open the tabs, and the id of a request opens that request. `inquiry-rules.ts` and `search-rules.ts` stop the build when an entry names somebody outside the tree or has a wrong date.

The places to search are suggestions that come from the places and the years of the family. These optional fields of `data/family.json` improve them:

- `personIds` of a hypothesis, the people it is about
- `records` of a place, the collections that a source confirms for it
- `researchIds` of a person, the older names under which finds about them were stored

The whole family sees the questions, what is known, and the hypotheses. Only an administrator sees the prompt for the agent and the finds, and `/api/research` answers only an administrator. The page builds the prompt from what the person already receives, so it holds nothing secret.

What an administrator finds is a new key, `research-find:<question>:<moment>:<id>`, and never changes the tree by itself. It waits until the `updates` list has a later entry about that person: whose `subject` is that person, a document that they own, or a hypothesis about them.

The years to search are never wider than what the papers prove. `life-limits.ts` takes the last year in which someone was alive and the first year in which they were already dead from the `record` of each document, the facts, and the notes, such as "Morreu antes de". A sentence with a doubt in it does not count. The prompt also lists each name as every paper writes it, and `spelling-texts.ts` adds the old spellings.

### Research request

The owner opens `?questions=request` and downloads one zip with the questions most worth searching, for an agent that reads the archives. `request-plan.ts` sets the order from the data: a new generation or a link to prove first, then the branch with `isSearchPriority`, then a question with a clue, then the closest ancestor.

The download marks its questions as asked, in `research-requests` of Workers KV. A question comes back when its proof enters the tree without closing it, when a new clue arrives, or when the owner asks for it again. The zip never holds a picture that cites someone alive, nor a word about health.

`searches` of `data/family.json` holds what was asked, each clue, and what was searched without a find, with `outcome` as `asked`, `clue`, `discarded`, `empty`, or `found`. The built page never holds that list. The family reads it in the diary, without what was asked, and the guest never receives it.

`pnpm run import:searches <folder>` rebuilds the list from every JSON file of a folder, so it can run again at any time. The zip carries an empty `buscas.json` in the same format, which the agent fills in and which goes into that folder.

## Recollections

The window `?recollection` asks the family what no document tells. `source/client/recollections` reads the tree, with the same gaps as the questions, and picks one question for the person linked to the e-mail. Nobody writes the list, and nothing leaves the page: no message and no e-mail goes out.

- A person is asked about relatives up to three steps away whom they may have known, by the years of both. The own life comes first, then the ancestors of the tree, then the closest people.
- Nobody is asked while a parent, a child, or a partner died less than a year ago. Nothing is asked about someone who died in the last five years, at a time that may be that recent, or before 18. The cause of a death, an illness, a separation, a parent who was not declared, and a couple with other partners or other children never become a question.
- A guest and an e-mail without a person get no question. The server refuses the route to a guest.
- `recollection-pace.ts` holds the pace: a few questions a day, one card over the tree a day, and a week of rest after "not now".

An answer is a common suggestion with the field `lembrancaId`, the kind of question and the people, and closes that question for everyone. When it is refused, the others can be asked again. "I do not know" closes it only for that person, in the key `recollection-reply:<email>:<question>`.

Approving an answer opens the form with the fact, or the parent, filled in, with who told it, and never with the level of a document. When a document already proves another part of the same fact, the level becomes the one of the family, and the source keeps both.

## Stories

The window `?stories=<branch>` tells each branch in running text. Nobody writes it: `source/client/stories` builds the sentences from the people, dates, places, and occupations of `data/family.json`, so the text changes with the data. The notes of a person do not enter. What is probable, only in a book, or told by the family says so in its sentence, and a part that depends on a link without proof opens with a warning.

A line follows the father, or the mother when the father is unknown, from the oldest name to the person of the branch. A partner whose grandparents are known gets a part of their own.

The window opens on `Melhores`, at `?stories`, and `?stories=branches` opens the branches. `best-discoveries.ts` takes one discovery of each topic that has a document, the one with the fewest doubts first. With fewer than three of them, as for a guest, the topics without a document enter too. Slavery stays in its own topic. A family without any discovery to tell has no such tab.

## Discoveries

The discoveries are the last tab of the stories window, at `?stories=discoveries,<topic>`. The topics are `cases`, `mistakes`, `records`, `slavery`, and `work`, and it opens on the records. A topic without content does not appear. The old `?discoveries=<topic>` still opens it.

The page computes what the fields of `data/family.json` can tell, in `source/client/discoveries`, so a new person or fact appears by itself. The records are the longest life, the longest marriage, the most marriages, the youngest marriage, the most common name, the city with the most people, and the oldest birth and document.

The cases it computes are twins, the widest age gap of a couple, marriages of cousins, births outside Brazil, and the details whose label starts with `Apelido`, `Cargo`, `Formação`, `Posto militar`, or `Profissão`. Only the dead enter, except in the nicknames, which a guest receives only for the dead.

A detail starts with what the card shows: `Capitão (source).`, `Lavrador (source).`, or `Name. Who told it.`, with `, provável` after a nickname that nobody confirmed. A person enters by the highest rank that opens a sentence, in the order of `militaryRanks`.

A document about slavery, prisons, or lawsuits that no item cites appears in a last card of its section, until someone reads it and writes the item. `recordRemarks` adds a sentence or a warning to a record while `subjectId` holds it, and leaves with the holder.

The build adds what `record` of the documents can tell, in `source/family-file/recorded-discoveries.ts`: the houses with enslaved people and who moved from one to another, the couple with the most children, the priests of the family, and the names that match the feast of the birth. The guests receive these items, and never `record`.

A case that needs an explanation, such as an arrest, a lawsuit, or a raid, is in `matters` of `record`, with its `kind`, a `text`, and the `placeId` and `year` when they are not those of the document. The build adds the name, the age, the place, the year, and the doubt about who the person is. A text of the kind `slavery` joins the house whose owner it names in full.

An item of `discoveries` tells what no document or field can hold, such as a nickname that only a book tells. Its `topic` chooses the tab and the section. The build refuses an item about someone who is alive or not in the tree, one with an unknown document, and a crime or an item about slavery without a person and a document.

The topic `crime` also holds arrests and arrest orders, and the text says which one the document tells. Being named in a case, as a victim, a witness, or a party, is not a crime. While there is no item with the topic `crime`, the section says that none was found.

A card warns by itself when the way from the viewer to one of its people has a probable link. The number of children is written and not computed, because the tree does not hold every child.

A guest receives only the items whose texts name nobody alive, without the documents that are closed to guests, and does not see the empty section of crimes or the oldest document, which may be closed to them.

## Numbers of the ancestors

Each ancestor has a number that the page computes: the person at the base of the tree is 1, a father has twice the number of the child, and a mother has one more than that. This is the Sosa-Stradonitz system. The numbers start again when the base of the tree changes, as the kinship words do. The sheet and the book show them, and the cards do not.

In the sheet, the number, the lines, and what the papers call a child show only the data. The `?` beside each label opens the explanation, whose text is outside the sheet, because the fade at the end of the sheet would cut it.

Someone who is an ancestor by more than one line has one number for each line. `source/client/family/ancestor-numbers.ts` lists the lines, with the smallest number first. The sheet shows each line from the last person that all of them share, and tells which ones pass a probable link. On the tree, only the ancestor where the lines meet has the sign with the count, because everyone above them repeats for the same reason.

## Natural children

A diamond at the top of the card, where the line of the parents arrives, marks a child of parents who were not married. It is filled when every paper that speaks of it agrees, and hollow when the papers disagree, and then the sheet shows what each one says. It comes only from `filiation` in the records, never from a missing marriage, and only for someone who has died. A guest sees it only when both parents have died too. The list of descendants says it in words.

There is no sign for adoption, because no record in the tree tells one.

## Help

Every `?` of the site is the same button, `.help-button`, and opens the same note, from `source/client/controls/help-note.ts`. The underlined words of the glossary open it too. In the page, the button has `data-help="<topic>"` and the text is in the element `help-text-<topic>`. In code, `helpButtonHtml` writes the button. A new explanation uses these, and never a window or a look of its own.

## Glossary

The window `?glossary=<word>` explains the old words of the documents, in alphabetical order. The words and their meanings are in the files of `source/client/texts` that end with `-words.ts`, one for each subject. Each meaning was checked in an old dictionary or in a historical study, and a new one needs the same. A word enters only when it is old, technical, or had another meaning at the time. A word that everyone uses today with the same meaning, such as `testamento`, stays out.

- `word` is the title, and its id in the address comes from it. `forms` has the plurals, the old spellings, and the abbreviations. The search of the site already joins many old spellings, so most of them need no form. An abbreviation such as `Alf.s` only matches with its period.
- `ordinaryPhrases`, in `glossary-texts.ts`, has the phrases in which a word of the list means something else.
- `source/client/glossary/glossary-uses.ts` finds in which documents and person sheets each word appears, and how the papers spell it. Nobody writes that. A word that appears nowhere leaves the list, so a guest only sees the words of what is open to them.

In the person sheet and in each text of a document, the first time of each word has a dotted line, and a press explains it there. Names that are links stay as they are.

## Book

The page writes the book as a PDF on the device of the visitor, with `@cantoo/pdf-lib`, which loads only then. The book has the same people, facts, stories, notes, and documents as the page, of whoever is alive too, by decision of the family. The PDF leaves the protection of the sign-in, so whoever saves it chooses who receives it.

The first screen shows the pages of the book in order, drawn in `source/client/scenes/book-preview`. The pages of a part that leaves go to its row, and the others come together. The cover, the tree, and the generations always enter, so no book is empty.

A line joins the pages of a part above its name and its page count. A touch on a page opens it large. A touch on a choice in the middle of a move starts from where each page is, with the speed it has, and goes to the last choice. A new `BookPart` needs its place in `bookOrder`, its names in `book-choices.ts` and `part-label.ts`, and its pages in `samples.ts`.

The documents and the people have a choice of their own, one by one, in `book-picker.ts`. It opens over the first screen, with the addresses `?book=documents` and `?book=people`. The shortcuts come first, then the search and the groups by generation, branch, or kind.

"Principais" has the shortest certain documents that name a person with their parents, which `proof-documents.ts` finds on its own. `book-selection.ts` keeps the choice on the device. It stores the name of a shortcut or the items left out, so a new document enters the book without another choice. The book starts with the tree, the generations, and the stories, because with everything it passes two thousand pages. "Usar tudo" brings the rest.

The page count of each document is measured once, so a choice changes the total at once. The pages of the people are estimated in proportion until the book is measured again, a moment after the last touch.

Each small page has its size from the start and shows a sheet of paper with a leaf until it is drawn, part by part. A page that fails shows an arrow, and a touch tries again. The look comes from `windows/loading.ts`, which has one `LoadingState` and serves any part of the page that waits.

The caption of a document takes the room it needs at the foot of the sheet, and the picture takes the rest. A long caption never starts another page.

`BookWriter` lays out the pages and hands each stroke to a press. `PdfPress` writes the PDF, and `SamplePress` keeps the strokes to draw a page on a canvas. Both measure the text in the same way, so the page counts and the pages of the first screen, small and large, are the ones of the PDF, without creating it. The leather cover comes from `cover-sheet.ts` in all of them.

## Comparison of documents

The window `?compare` shows a pair of documents together, each with its zoom and its transcription. Its value holds both, separated by a comma. It opens from a disagreement in the sheet of a person, already at the lines that disagree, from the reader, and from the archive. A tall phone stacks the two, and a wide screen puts them side by side.

`source/client/family/disagreements.ts` finds by itself where two documents disagree about the birth, the birthplace, or the death of a person. It reads only `record`, so nobody writes a disagreement by hand:

- A person cited with `isProbable` does not count, because the document may be about someone else.
- An age counts from the date of the act, with the whole year in which the birth fits. An age told as approximate gets two years more on each side.
- A place inside the other is not a disagreement.

A locked document cannot be chosen, and its reading stays out of the sheet. A guest receives no `record`, so a guest sees no disagreement.

## Dossier

The window `?dossier` writes, on the device of the visitor, a PDF and a ZIP about one person, about the path from that person to the visitor, or about that person and the ancestors. Its value is the person. The PDF uses the writer of the book and holds the sheets, the level of each link, and the documents with their transcription. The ZIP holds the pictures as they are in the archive.

The PDF of the dossier and the PDF of the book tell where each document came from: its `location` and, when `address` is a web address, its link, in small type under the sheet and in the subject of the file. The ZIP tells the same in a text file. The data has no day of consultation, so no file states one.

Locked documents stay out of both. A guest has neither the button nor the window.

## People

The window `?people` lists everyone in the tree by name. Its value holds the filters, separated by commas: branches, `living` or `deceased`, levels of `LinkLevel`, groups of kin such as `cousins` or `ancestors-3`, centuries, places, surnames, and `complete`, `no-date`, `no-document`, or `no-photo`. A guest does not have the filter of what is missing. The search and the chosen names do not go into the address.

Every filter is a list of several options. All of them are chosen at first, and the button then says `Todos`, which is never an option of the list. Each row has `Só este`, and taking out the last one brings all of them back. A filter without a choice has no value in the address.

`source/client/features/common/filter-fields.tsx` draws the filters of a window: two fit side by side, and with more, a phone keeps them behind one button. A list stays of single choice only when the options exclude each other, such as the reach of the tree and the tabs of a window.

The filter `?confirmation` takes one or more of the same levels, as in `?confirmation=document,very-probable`. Without it, the tree opens only with who is confirmed, by a document or by the family, and the button of the filters counts one. Opening someone who is hidden, by a link, the search, or the bell, turns on the levels up to the one of that person, and the notice offers the way back.

`source/client/family/person-traits.ts` reads the other filters from the data, with no list written by hand. The tree and the list of people share them:

- `documented` keeps who has a document, or who has none. A guest does not have it.
- `era` takes centuries, from the first to the last dated fact of each person, or the century of the oldest paper that cites them. In the map, it filters the facts instead.
- `from` takes the places of a life, each with the larger places around it.
- `life` takes `living` or `deceased`.
- `news` takes `new`, who has the badge `Novo`, or `seen`. Who is opened stays in the choice until a filter changes. A guest does not have it.
- `surname` takes the surnames of the family.

The fields of each window stand in alphabetical order. `source/client/controls/trait-fields.ts` draws those of the tree when the drawer opens, so the first screen does not wait for them.

The level of a person is the weakest link on the way to the visitor, the same way that the sheet shows, and `source/client/family/path-level.ts` works it out.

Who came in by marriage takes the weaker of the level of the partner and the proof of the marriage. A union without a proof of its own follows the origin of the person who came in, and is never less than told by the family.

For a guest, the living have no level, and the links to them stay out of the count: the level then speaks only of the links that the guest can see.

The filters hide who does not match. `source/client/controls/tree-matches.ts` keeps, with a lighter look, only who links a match to the start person in the canopy, the lines, the fan, and the 3D tree, and the canopy opens the limbs on the way. The generations and the map list only the matches. The legend explains the signs and has nothing to press. The family view has no filters, so it hides the button that opens them. The list of people filters by the same level.

## Photos of people

Each person has at most one photo, and `?photo=<person>` shows or changes it. The Worker accepts a photo, or its removal, only from the e-mail linked to that person in the access window, or from an administrator. An e-mail without a link changes no photo. The page hides the buttons, but the Worker decides.

The device crops the photo and sends a JPEG of 640 by 640 pixels. The Worker refuses anything else, or more than 400 kB, and takes out the segments that may tell where and when it was taken. The photo stays in Workers KV as `person-photo:<person>`, and never in this repository. Its metadata holds a version, which is part of the address, so the browser keeps a photo for a week and still shows a new one at once.

`portrait` of a person in `data/family.json` holds a picture that someone found, such as a painting, in `documents/portrait-<number>.webp`, which is encrypted, with its `credit`. It shows only while the person has no photo in Workers KV. `kind` is `photo` or `imagined`, and the page says so when it is imagined.

The camera on the face in the person sheet opens the photos of the device at once, and then the window to frame the face. A tap on a face with a photo shows it large, with the button that removes it.

A guest sees every photo, also of who is alive, and changes none. Of a portrait of who is alive, a guest gets no credit. The initials stay under the photo, and appear when there is none or when it does not load. The book, the shared picture, and the 3D tree use only the initials.

## Home screen app

The page opens as an app from the home screen of a phone. The build writes `manifest.webmanifest`, and the page asks for it with credentials, because Cloudflare Access answers any other request with the sign-in page.

Safari asks for the icon of the home screen without cookies, so Access would refuse it. The build puts that icon inside the page as a `data:` address, and no file has to be open to visitors.

The app keeps nothing for use without a connection, and it has no service worker. These parts change only inside the app:

- The page covers the whole screen, and `env(safe-area-inset-*)` keeps the buttons away from the edges.
- A link with `data-file` opens the share sheet with the file, because a download there may leave the person in a viewer without a way back.

When a request finds that the session has ended, a notice offers to sign in again, in the browser too. It loads the page again, and Access asks for the account.

iPhone copies the cookies of Safari when the icon is added. After that the app has its own, so its sign-in ends on its own time.

## Export

The window `?export` lists the ways to take the tree. Each one opens in the same window, with a value of its own: `file`, `image`, and `print`. The dossier and the family reports open in windows of their own. The list is `source/client/export/export-options.ts`, and a new way is one more entry there. A guest sees every entry, and those that are only for the family are closed with a lock. The old address `?share` opens the picture.

The page makes each file on the device of the visitor from the same family as the page, so nothing goes to the server.

### Family reports

The window `?report` holds two reports, and each one appears on the screen and as an A4 PDF. They also open from "Mais" in the sheet of a person, which gathers what can be taken from it: both reports, the dossier, and the link. The PDF uses the writer of the book.

- `?report=descendants,<person>` lists everyone who came from one person, by generation. A second person after the first keeps only the children of both. The numbers are those of d'Aboville: 1.2.3 is the third child of the second child of number 1. Whoever descends by two paths is listed in the first one, and the second points to that number. Without a person, it starts from the ancestor with the most descendants.
- `?report=family-sheet,<person>,<person>` is the sheet of one couple: the facts of both, their parents, the union, the children from the oldest to the youngest, and the documents with their source. When only one parent is known, the second value is `none`. The PDF shrinks the letters a little to fit in one page, and goes on to a second page when that is not enough. Clues are not documents of the couple, so they stay out.

On the screen the kinship speaks to who is seeing it, by `source/client/family/kinship-to-root.ts`, and names the person of the tree only when it is someone else. The PDF always has the name, because it travels. A probable link is marked, and so is everyone who comes after it. Both reports read the same family as the page, so a guest gets no date of anyone alive and a reserved document stays closed. `source/client/scenes/family-reports/` holds both.

### Tree to print

`?export=print` draws the tree of who the page starts from in the model that the person chooses: the nearest ancestors, every ancestor in rings, and the whole family. The person also chooses the paper, from A3 to A1, and receives a PDF with 3 mm to cut off on each side. Whoever is alive appears with the name and no date, because a frame hangs where visitors see it. A probable link is a dashed line, with a legend. Couples have the same rings, colors, and word for the separated as on the page.

The whole family has only who the filters of the tree keep. Where the names do not fit in one sheet with letters that can be read, the drawing grows over several sheets that are put together, the window says how many, and the PDF has one page for each. A line that crosses a generation has its own place between the names, and no name enters the corner of the title and the legend.

- `source/client/scenes/print-tree/` turns each model into plain shapes. The canvas of the preview and the PDF draw the same shapes, so they never differ. `ring-papers.ts` gives each paper as many rings as keep the names legible. The window and the sheet say what is left out.
- Letters are outlines from `letters.json`, taken from EB Garamond, which has the Open Font License. The PDF stores the outline of each letter once and stamps it wherever it is written, in `letter-stamps.ts`. The print shop needs no font, and the PDF has no text to search: the EB Garamond of Fontsource has other widths, so embedding it would move every name. The models and the letters load only when the person asks for them, and `print-worker.ts` writes the PDF away from the page.

### File for other programs

`?export=file` offers a GEDCOM 5.5.1 file, which genealogy programs read. It has the people, facts, notes, hypotheses, and sources, with the text of the documents and without their pictures.

The file never tells a weak fact as a proven one:

- `QUAY` of each cited source follows the proof: 3 for `certificate`, `document`, and `original`, 2 for `indexed`, 1 for `book`, `family`, and `probable`, and 0 for a document that is only a clue.
- The date of a probable event is written as interpreted, with the word for probable beside it, and its note says so.
- `STAT` of the link to the parents is `proven` with a document and `challenged` when it is probable. Many programs skip that tag, so a note of the person gives the level in words.
- A hypothesis is a note that says it is open, linked to the people it is about.

Other spellings from `searchNames` go in a note and not as names, because some of them are in no document. Whoever is alive is marked as `confidential`. A guest has no such file.

## Drive copy

The site is the only place to edit, and a folder of Google Drive receives a copy. After each push to `main`, `.github/workflows/drive-copy.yml` runs `pnpm run copy:drive`, which turns the documents of `data/family.json` into PDFs with their real names and writes the index as a Google Doc. The logs are public, so they have only counts.

- The name is the year, the word for a hypothesis when the document is only a clue, and the title. The parts of one inventory, whose identifiers differ only in the end such as `-image-03-a`, become one PDF.
- Only a new or changed document is sent. A renamed one keeps its file and its link.
- Nothing is deleted. A document that leaves the site stays in the folder, and the index no longer lists it.
- The tree goes last, as the GEDCOM file that the page exports, written from `data/family.json`. An older deployment refuses it, and the workflow fails after the documents and the index are saved.
- The index and the tree are written again each time, so an edit made in Drive is lost.
- What an administrator changes in the page does not reach the copy until it enters `data/family.json`.

`source/drive-copy/receiver.gs` is the other side, an Apps Script project of the Google account that owns the folder, with `source/drive-copy/appsscript.json` as its manifest. Its only permission is `drive.file`, so it reaches the files that it created and nothing else in that Drive. A change in either file needs a new version of the deployment there.

The address of the deployment is the secret `DRIVE_COPY_ADDRESS` of GitHub Actions. Whoever has it can write in that folder, so treat it as a password. To stop the copy, archive the deployment or delete the secret. Without the secret the workflow sends nothing and passes.

## Addresses

The query string holds the whole state of the page: the view, the filters, the person, and each open window by its own name.

A window with something to say has a value, such as `archive`, `compare`, `document`, `dossier`, `edit`, `export`, `hypothesis`, `kinship`, `origins`, `people`, `photo`, `questions`, `report`, `suggestion`, `suggestions`, and `tree-3d`. The others have none, such as `about`, `appearance`, `book`, `calendar`, `dates`, `failures`, `history`, `notifications`, `recollection`, `timeline`, `tour`, and `week-summary`.

`source/client/app/open-windows.ts` lists every name. Nothing that a person types goes into the address.

The map writes what it shows under names of its own: `place` for one place, `route` for the path of one person, and `places` and `off-map` for its two lists. A place needs an entry in `places` of `data/family.json`, with its position, before the map can show it. A city that has none leaves its events off the map.

The old name `mysteries` still opens `questions`, and `documents` and `sources` still open `archive`.

Every document of the archive has one card of the same shape:

- The pages of one document share a card, which tells how many there are, and the arrows of the reader go through all of them. `source/client/scenes/documents/document-sets.ts` finds them by the title, without a field for it.
- A record known only from an index goes in `indexRecords` of `data/family.json`. Its card opens the site that has it.
- `sheetAddresses` of a document gives the address of each page, when they differ. The link of the reader follows the page on the screen.
- `source/client/scenes/documents/document-owner.ts` writes the line below the title. When the title is about someone else, the line names the relative and says what they are to that person.
- `source/client/archive/archive-filter.ts` has the filters, and the value of `archive` in the address holds them. What was typed and the chosen people stay out of the address.
- A document that arrived since the last visit is new until it opens. The Worker keeps it as `paper-<document>`, beside the people.

The page takes an unknown name or value out of the address without a new entry in the history, and opens as if it was not there. A visit to a path that does not exist goes to the first page. A missing picture or API path still answers with an error.

## Access

The Worker answers nothing, not even a picture, before it checks two things: the token that Cloudflare Access sends with each request, and whether the e-mail in that token may enter. These variables of the Worker, set in Cloudflare, turn it on:

| Variable                | Value                                                        |
| ----------------------- | ------------------------------------------------------------ |
| `ACCESS_ADMINISTRATORS` | The e-mail of each owner of the site, separated by commas    |
| `ACCESS_AUDIENCE`       | The AUD tag of the Access application that covers the Worker |
| `ACCESS_TEAM_DOMAIN`    | The team domain, with `https://`                             |

Without `ACCESS_AUDIENCE` or `ACCESS_TEAM_DOMAIN` the site stays closed to everyone. With an empty list, only the owner enters. `keep_vars` in `wrangler.json` keeps the variables on every deploy.

The owner opens the menu of the page and chooses the access item to add or remove an e-mail, or to link an e-mail to a person of the tree. The list and the links live in Workers KV, so no e-mail is in this repository, and a removal takes up to about a minute to reach every location. The window reads the list when it opens and with its refresh button, never by itself, because each reading lists the keys.

The window opens on the list. `?access=new` shows the form for a new e-mail, and `?access=<id>` shows one person, where the id is the start of the digest of the e-mail, so the address never holds an e-mail. The person of an administrator is chosen once, and the Worker refuses to link it to another e-mail.

Each e-mail has one access profile, `AccessProfile` in `source/infrastructure/access-profile.ts`: guest, family, administrator, or owner. The owner comes only from `ACCESS_ADMINISTRATORS`. An administrator gets `Adicionar visitante` in the menu, with only the form of a new guest. The Worker accepts that addition alone: an administrator never reads the list, and never changes or removes an access.

The entry of any other e-mail in Workers KV holds its `profile`. An older entry holds it in `kind`, and one with neither is family. A guest entry may hold `expiresAt`, and the Worker refuses the guest from that instant on. A guest entry with an end that cannot be read is refused too, and so is an entry that is not a JSON object.

A new invitation lasts 1, 3, or 7 days, and the Worker refuses a longer one or one without an end. An older entry keeps its term until the owner changes it. An e-mail whose invitation ended can be added again.

### The session of a guest

A guest stays in for two hours after the sign-in, whatever `expiresAt` says. After that, the Worker answers every request of the guest with 401, and the page says that the visit ended. The open page asks the Worker again at that moment and when the phone wakes, so nothing stays on the screen. The family keeps the session of Access.

The button of that page goes through `/cdn-cgi/access/logout`, which ends the global session of Access too. Without that step, Access could issue a new token without a sign-in.

Access may also renew the token by itself while the global session lasts, so the Worker asks `/cdn-cgi/access/get-identity` of the team when the guest signed in, and counts from there. When Access does not answer, the Worker counts from the token (`iat`). In that case, a session duration of the Access application shorter than the global one of the team lets the two hours start again, so keep it equal or longer. Both are 24 hours by default.

### What the device keeps

The browser keeps a copy of the page, but asks the Worker before each use of it. The Worker checks the access first, and answers 304 only when the page and the changes in the tree are the same. So the family data is not downloaded again on each visit, and a new edit or a new version appears at once.

A refusal empties that copy with `Clear-Site-Data`, so a device that lost its access keeps none after the next visit. Never move the family data to `assets`: those files stay in the device for a year without a question to the Worker, and a guest may read them.

`source/infrastructure/start-answers.ts` writes the answers that the page needs to start at the end of the page of the family: the linked person, the changes in the tree, and the photos. The page uses each one once, and asks the API again when it comes back from the history of the browser. A guest gets no such answers.

### Who is online

The list shows the owner whether each invitation was accepted, when it ends, when the session ends, and who is online. Nobody else receives these facts: the Worker refuses the list to everyone else.

An open page calls `GET /api/access` when it opens and every five minutes while it is on the screen.

The Worker keeps one record for each e-mail in Workers KV (`access-visit:`), with the last visit, the sign-in, and the end of the token. There is no history, and no record of what the person opened. A new visit replaces the record at most once every four minutes, so the free plan has room for it. Someone is online when the last visit is less than ten minutes old, and an invitation counts as accepted from the first visit. The record goes away with the access.

### Access profiles

A permission belongs to a profile, never to a person. `source/infrastructure/profile-permissions.ts` holds what each profile starts with, and the owner changes the family and administrator profiles in the access window. The choices live in Workers KV (`access-profiles`) and reach everyone with the profile in about a minute. The Worker checks each permission again in every request.

| What                                         | Owner | Administrator, at the start       | Family, at the start |
| -------------------------------------------- | ----- | --------------------------------- | -------------------- |
| `canSend`: send suggestions                  | Yes   | Yes                               | Yes                  |
| `canEdit`: edit records, undo own changes    | All   | Own branches                      | No                   |
| `canReview`: answer suggestions and finds    | All   | Own branches                      | No                   |
| `canSeeHistory`: see the history of the tree | All   | Own branches                      | No                   |
| `reservedReach`: open reserved documents     | All   | Own branches, and what cites them | Only what cites them |

`canReview` needs `canEdit`, because an approval edits the tree. The owner can do everything, and a guest nothing beyond the page of the guests, so neither can change. Every administrator can add a guest, which is not a permission that the owner turns off. Apart from that, only the owner reaches the accesses, the levels, who is online, and the deletion of suggestions. An administrator needs a linked person, because the person gives the branches at the start.

The owner can see the site as a profile before saving it. The preview changes only the page: the requests still go out as the owner, so the lists of suggestions and of history show everything.

Each change in the accesses leaves one record in Workers KV (`access-log:`), with who made it, when, and what changed. The record is in the metadata of the key. Only the owner sees them, the last 100.

The branches of a person come from the blood. Who only married into the family has the branches of the partner, or of the children. The login decides, never the person that the page is seen as.

The owner can choose other branches for one administrator, in the screen of that e-mail. Only the reach belongs to the person: what an administrator may do stays in the profile. `branches` in the record of the access (`acesso:`) keeps the choice, which then replaces the branches of the person in the edits, the history, the suggestions, the reserved documents, and the news.

Without a choice the branches follow the linked person, and a change of profile forgets the choice. More than one administrator can have the same branch.

The list of e-mails has the person who is looking first, then the owner, the administrators, and everyone else, each group by name. Every list of people also starts with the person who is looking, and the rest goes by name.

### Reserved documents

A document whose owner is alive starts reserved, and `isReserved` in the data says otherwise. The owner changes the level in the document itself, and `document-levels` in Workers KV keeps the choice.

The build writes a lock in the place of each reserved document, with only its kind, year, and owners, and leaves its pictures and its address out of the page. The Worker sends the text and the pictures only to the owner, to the people cited in the document, and to whoever the access profile allows.

A document is of a branch when one of its owners is, or, without owners, when everyone cited is. When a document is reserved after the build, the Worker takes it out of the page before it sends it. The book, the export, the comparison, and the dossier leave locked documents out.

Whoever may open a reserved document sees its picture with a lock in the center, wherever the picture is small. `reservedSealHtml` in `lock-look.ts` draws it, and a reader with a screen reader hears that it is reserved.

`access-rules.json`, `document-texts/`, `email-news.json`, `site-version.txt`, and `tree-watch.json` hold what the Worker needs for these decisions, and it answers 404 to anyone who asks for them.

### News by branch

The page no longer carries the `updates` of the data. The Worker sends each person the ones about their branches, and about a reserved document only to who may open it. An update without a `subject` goes to everyone, so give one to every update about a person or a document. The page itself hides the notice of a change made in the page for another branch, because the tree needs that change anyway.

### What only an administrator sees

A badge with a lock marks each screen, or part of one, that the server gives only to an administrator, and the items that open them stay together in one list.

The last group of the menu ends in one item with the lock, `?administration`, which turns to that list inside the menu. `source/client/controls/admin-items.ts` says what the list holds, which permission shows each item, and the windows that it opens. The number beside an item counts the unread notices that lead to those windows, and opening the item marks them as read. A profile with only one item gets it directly in the menu, with the lock.

Whoever edits a person gets no offer to suggest: `contribute` opens the form of a new relative, and the suggestion form stays closed. An administrator of a branch can still suggest about the people of the other branches, from the person.

The page adds them only after the server says that the person is an administrator, so the page that anyone else receives does not have it. `adminBadgeTexts` in `source/client/texts/access-texts.ts` holds the text, which changes when there is more than one administrator. Put the badge only where the Worker refuses the others.

### What a guest receives

The build writes two pages: `dist/index.html` for the family and `dist/guest/index.html` for guests, which `source/client/guest/guest-family.ts` reduces before anything is written. With changes in the tree, the Worker reduces the changed family in the same way.

The Worker gives a guest only the second page, the scripts, styles, and icons, and the pictures of documents that `source/client/guest/open-documents.ts` opens. Every other file answers 404, and the API answers 403 to everything but `GET /api/access`, the routes that read photos, and `POST /api/site-failures`.

- Someone alive appears with the name, the photo, and the place in the tree, and nothing else.
- A text about someone who died is left out when it names someone alive, a person outside the tree in a recent generation, or a personal number.
- A document opens by itself when it is from before 1927, its text and the place that keeps it have no later year, and nobody alive or personal number is in it. A later year means a recent copy, with data of today in the picture. `reviewedFiles` opens another one after someone reads the whole picture.

The family can open `/guest/` to see the page of the guests. The build stops when that page is missing or shows a private text.

Whoever has a link is recognized as that person on any device, and the server tells each visitor only their own link. A link alone lets nobody in.

The policy of the Access application still decides who can sign in at all. To let the list alone decide, use the Allow action with the Everyone rule there, and only after this Worker is deployed.

## Previews

Workers Builds runs `wrangler preview` for each branch other than `main`. The `previews` block of `wrangler.json` gives the previews their own KV namespace, so they never write in the one of the site. Previews do not inherit the variables of the site. Without `ACCESS_AUDIENCE` and `ACCESS_TEAM_DOMAIN`, a preview answers every request, also for pictures, with the closed page.

## Deployment

Workers Builds publishes the site when a change enters `main`. To publish by hand, `pnpm run deploy` runs `wrangler deploy`, which builds first, and it needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`.

After a deploy, `pnpm run build` followed by `pnpm run check:site` compares the published site with `dist`. It checks that the page and every file are the ones of the build, that the page asks search engines to stay away, that the list of suggestions is closed, and that an empty suggestion is refused. It stores nothing. To undo a deploy, run `pnpm exec wrangler rollback`.
