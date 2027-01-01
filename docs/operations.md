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

`pnpm run build` runs Vite, which writes into `dist`, the folder that Wrangler publishes. Vite fills `source/client/index.html` with the markup in `source/client/markup`, the texts in `source/client/texts`, and the family in `data/family.json`, and it copies `source/client/public`. Its `prebuild` step runs `toolkit open`, which opens the encrypted files in a build outside GitHub Actions, such as Workers Builds.

The build fails, and leaves no `dist` behind, in these cases:

- A file of the site is still encrypted, so no unreadable page is published.
- `_headers`, `robots.txt`, or the page stops telling search engines to stay away.
- `data/family.json` is missing or still encrypted. The build can then write a placeholder page from `source/client/placeholder-page.ts`, and that page must never replace the live site. So the build writes it only with `PLACEHOLDER_PAGE=allowed`, which `scripts/dev.ts` and the build job of CI set, and a deploy never does.
- `data/family.json` writes a field that the site computes, or has someone with no link to the rest of the tree.
- The script or the style of the page, or the script of the book, passes its compressed size in `source/checks/size-rules.ts`.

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
- `matters`: the cases that the paper tells, for the discoveries.
- `places`: the lines of the transcription that say it.
- `unread`: what the paper has and nobody could read. Never fill it in.

`match` is not on the paper. It says who we concluded the person is in the tree. A probable match needs a `reason`. Leave `match` out when nobody knows.

`source/checks/document-record-rules.ts` refuses a name that is not on its lines, and people, places, or roles that do not exist. Guests do not receive `record`.

`source/family-file/recorded-facts.ts` fills a person from the records that cite them, so nobody copies a paper by hand. What `data/family.json` writes always wins, one field at a time:

- `birth`: around the year that the age gives, from the youngest age, and the birthplace when every paper agrees on it.
- `death`: before the first paper that says that the person was already dead.
- `factSources`: the documents that tell each fact.
- `godparents`, and `godchildren` who are outside the tree.
- `details`: the occupation, when nobody wrote one and `occupationNames` in `recorded-facts-texts.ts` has today's word for it.
- `parentageProof`: `document`, when one paper names the person and both parents, and only the family told it before.

A probable match, or a document that is only a clue, counts only when `factSources` of the person already names that document. The result is then `probable`. `people` of a document has everyone that its record matches for certain. Write there only who the paper is about without saying the name.

The index in the Drive lists everyone each document cites, with the role, from the same records.

### Parts that load later

The first screen loads the tree, the person panel, the search, the filters, the menu, the lists of the header, and the notifications. Every other window, the map, the menu of the long press, and the dates of today in the bell are in `source/client/app/page-parts.ts`. Each one is a separate script. The page loads them one after the other, in the background, right after the first screen. A guest skips the windows of the family.

A tap that comes before the script waits for it, and the page says so when it takes long. An address that opens a window, or the map, loads its script with the first screen. A new window goes in that list, and never as an import of `page.ts`.

A failure shows a notice with a button. The button asks for the script again. When the script is gone because a new version was published, the page opens the new version at the same window. An open page keeps the scripts that it already loaded, so a publication does not affect it.

`main.ts` waits for those scripts, so no other script may import it. `vite.config.ts` keeps it apart from the rest of the first screen for that reason.

The build fails when the scripts of the first screen, together, pass the limit of `source/checks/size-rules.ts`.

### Pictures of a document

`source/client/scenes/documents/picture-worker.ts` decodes the sheets away from the page, because a large sheet decoded in the page stops it. The worker also sends smaller sizes of each sheet, and the reader draws the smallest one that is still sharp. The reading starts with the first sheet, and waits for a later one only if it gets there first. A browser without the worker decodes in the page.

### Speed limits

`pnpm run check:speed` opens the built page in Chrome as a phone with a processor four times slower. It opens every limb, drags and zooms the tree, and changes the theme, more than once. It fails when the best round passes a limit of `source/checks/speed-rules.ts`. The build job of CI runs it, and skips it when the family file is closed.

The time limits are loose because the machines of CI vary, so the count of page parts for each card is the strictest one. `canopy-foliage.test.ts` holds the parts of the leaves too, with an invented family.

A limit goes up only on purpose, with the reason in the pull request.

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
| `GET /api/person-photos`              | Family             | Lists who has a photo, with the version of each one       |
| `GET /api/person-photos/<id>`         | Family             | Sends the photo of a person                               |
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

The owner is an e-mail of `ACCESS_ADMINISTRATORS`, or a signed-in request with the header `authorization: Bearer <ADMIN_TOKEN>`. `ADMIN_TOKEN` is a secret of the Worker, set in Cloudflare and never in this repository.

## Suggestions and notifications

An administrator reviews the suggestions in the page, and whoever sent one follows it there. Approving one opens the person with the words of the suggestion already in the form, and saving puts the change in the tree and answers the sender. An administrator can also approve without a change. The suggestion then waits, and the administrator puts it in the tree later or marks it as added.

The bell shows these kinds of news:

- What changed in the tree, from the optional `updates` list of `data/family.json`. Each update has an `id`, a `createdAt`, and a `title`, and may have a `detail`, a `subject` to open, and the `authorId` of the person who should not see it as news. The `kind` of a subject is `document`, `hypothesis`, or `person`, and its `id` names which one.
- Suggestions, answers, questions, and replies, which the Worker reads from Workers KV. Nobody is notified of what they did.
- The dates of today that are worth remembering, which the page reads from the tree. [Family dates](#family-dates) says which ones.
- For the owner, the summary of the week. [Summary of the week](#summary-of-the-week) says what it holds.

Workers KV has no transactions, and the last write to a key wins. So two people never write the same key: each answer is a new key, `suggestion-event:<suggestion>:<moment>:<id>`, the last event gives the status, and each read mark is a new key of one e-mail, one moment, and one notification, where the latest choice counts, even when it arrives first.

Marking all as read is also a new key, with everything read until that moment, and it deletes the older keys it replaces. The page counts the moment of each choice by the clock of the server. This keeps every change without a Durable Object or a database.

The page asks for news when it opens, when the visitor opens the bell or comes back to the page after a minute, and every five minutes. A change takes up to about a minute to reach every location.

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

Nothing changes in the tree by itself. An administrator reads the warnings in their own window (`?alerts`), which shows both facts side by side, and the bell has one line for each day with something new. The owner sees every warning, and another administrator only the ones about their own branches.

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

- The cron trigger runs at 6:00, 9:00, and 12:00 UTC. The first run makes the backup of the day, and the others only try again when it is missing. One expression with three hours counts as one cron trigger, and the free plan has few of them for the whole account.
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

The Workers Free plan allows 1,000 writes in a day, and each report uses two. So the Worker takes at most 10 reports a day from one network address, 20 from itself, and 80 in all, and refuses a report over 2 kB. `site-failure-limit:<day>` keeps those counts for two days, under a digest that changes every day. A page sends each failure once, and at most five. The Worker stores a repeated failure of its own once every ten minutes in each instance.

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

## The tour of the first visit

`source/client/tour` darkens the page and lights one place at a time: the card of the visitor, a relative, and the button that suggests or edits. A visitor whose tree is not their own starts at the search instead, and a guest gets no step about suggestions. Each step names its element in `tour-steps.ts`, and the light follows that element on every frame, so a change of layout needs no change there.

The tour opens by itself once for each e-mail, after the opening film, and never over an address that opens a window or a person. `POST /api/tour` stores that under `tour-seen:` in Workers KV, and the device remembers it too. The menu shows the opening film again and then the tour, and skipping the film goes straight to the tour. `?opening` and `?tour` open each one alone. Its script and its style load apart from the first screen.

## Menu

The menu has few items, in groups of more than one, and a window that only complements another opens from inside it:

- The kinship of two people opens from the people window, takes its place, and goes back to the same list.
- The timeline opens over the dates window, and closing it returns there.
- The journey opens from the map, because both tell where the family lived.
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
- One button opens every limb, and closes them once they are all open. Closing stops at the generations that are always open. The button that frames the tree changes only the zoom. On a narrow phone the zoom buttons leave, because two fingers do the same.
- A couple stands side by side with a pair of rings, and siblings stand apart, joined by the line above them. In the canopy a frame also holds the couple. `itemGaps` in `canopy-measures.ts` keeps siblings further apart than a couple.
- When other relatives stand between the couple, the rings go where their branches meet, above the child. `source/client/tree/couples.ts` draws the rings for people with a relationship and for the parents of the same person. The children come down from the rings.
- A flag on the card tells the state of birth in Brazil, or the country. `source/client/family/birth-origin.ts` reads it from the entries of `places` with the fact `birth`, or with a label that names an origin. Two births in different countries give no flag. A probable birth, or only a baptism, gives a dashed flag.
- A new country needs its name in `origin-texts.ts` and its drawing in `card-flag.ts`. A state without a drawing there keeps the flag of Brazil with its code. The legend shows one flag, on its example card.
- `source/client/tree/camera.ts` moves the tree. The zoom stretches what is already drawn, and the tree is drawn sharp again once the fingers stop. `leaf-merging.ts` joins the leaves of a large tree in a few paths, and only the limbs on the screen grow when every limb opens.
- The places in the tree are written in `rem`, and the camera divides its zoom by the size of the text of the page, so a larger text keeps every card in proportion and only starts the tree closer.
- The inks of the drawing are variables of `tokens.css`, so a change of theme draws nothing again, except the fan. Every transition waits while the theme changes. `theme.ts` stores a theme only when a person chooses one in the appearance window, so the page follows the device until then.
- A window that draws its list on every opening is emptied shortly after it closes, so a closed list does not slow the page. `closed-dialogs.ts` lists these windows. A window that keeps something between two openings, such as the finished book, never goes there.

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

`godparents` of a person lists their godparents, and `godchildren` lists only the godchildren who are not in the tree: the page finds the others from their `godparents`. Each one has a `personId`, for someone of the tree, or a `name`. It may have a `note` and `isProbable`. Use `personId` only when the record leaves no doubt about who the person is.

The person sheet, the edit form, the book, and the GEDCOM file show them. The GEDCOM file writes `ASSO` with `RELA Godparent` for someone of the tree and a note for the others. A guest gets no godparent who is alive.

## Icons beside text

`source/client/styles/icon-text.css` has the only rule that puts an icon beside a text. It covers every link, button, label, and summary with an icon, and centers both. `source/checks/icon-rules.ts` runs with the repository check. It refuses a style that changes the alignment of one of those elements, or that moves an icon by hand.

## Link confidence

The person sheet, the tree, and the fan say how sure each link between a person and their parents is. The level comes from `parentageProof` in `data/family.json`, or from `proof` when the first is missing, so it rises by itself when a proof enters. Nobody writes the level, and there is no percentage:

- Confirmed by a document: `certificate`, `document`, or `original`
- Confirmed by the family: `family`, for someone a relative knows or knew
- Probable: `book`, `indexed`, or `probable`

The reason is the note that starts with `Os pais`, then the source of the birth or baptism of that person, then the name of the proof. In a probable link, that note tells why and ends with what is missing, in a sentence that starts with `Falta`. A probable place tells its reason in the field `reason`. The build refuses a probable link or place without a reason, and the form asks for it.

When the family confirms only one of two parents, `familyParent` has the id of that parent: the link to the other one stays probable, and only that link gets a dashed line.

Siblings without parents in the file may have `siblingProof`. When it is probable, the link between them is dashed, and a note that starts with `O parentesco com` tells why. The build refuses it without that note.

The sheet also lists what is still to confirm about a person: a date, a full name, or the name before marriage. `source/client/panel/to-confirm.ts` reads that from the data, so an item leaves by itself. It does not put the person in doubt.

The way to the visitor follows the links with the fewest probable ones and lists those. A dashed line and a small label mark every probable link. A card has a dashed edge when the way to that person passes a probable link, and the legend explains both. Screen readers hear the level too.

A guest does not see the level of a link whose child is alive.

A note tells only what no other field of the sheet shows. The build refuses a note that opens with a kinship to someone in the tree, because the sheet already lists parents, children, siblings, and marriages. It also refuses a label with a colon, such as `Certo:` or `Falta:`, in a note, a reason, a document summary, a hypothesis, or a discovery: a note is made of whole sentences.

Where to look for the next record does not go in the notes. `searchHint` of the person has it, and the window `?questions` and the prompt for the agent show it above the places they work out by themselves.

The years of a card follow one pattern in every view. Someone alive has the year of the birth and an open dash, as in "1969 –". Someone who has died always has a cross, and a year still to be found stays out: "1965 – † 2022", "~1805 – †", "† 2026".

With neither year, the card shows the oldest baptism, marriage, or document that names the person, such as "† Citado em 1796". `source/client/family/known-year.ts` reads that year, and leaves out the documents that are only a clue. A record with no picture on the site counts when `mentions` of the person has its `title` and `year`. It is not a fact of the life of the person, so the dates, the journey, and the GEDCOM file do not use it.

## Questions

The window `?questions` lists what the family still wants to find. Nobody writes that list: `source/client/questions` reads the tree and asks one question for each person who has died and has no parents, date, or place, or whose link has no proof. A question leaves the list when `data/family.json` gets the proof. People who are alive never enter. A hypothesis about nobody in the list is an item of its own.

A card above the list opens `?questions=proof`, which tells how much of the tree has proof, for each generation and for each side. `source/client/family/ancestor-proof.ts` counts it from the data, from the person linked to the email or chosen in "Ver como":

- The total of a generation is every place in it, such as 16 for the parents of the great-grandparents, and not only the people already found.
- A place takes the weakest link on its own way to the visitor, with the rule of `path-level.ts`. Only a way with a document in every link counts as proven. What the family tells and what is probable have their own parts of the bar.
- Someone who is an ancestor through two lines fills two places, and each place follows its own way.
- A line stops at the first person whose parents are unknown or probable. That row leads to the question about that person, and says how many ancestors wait for the same proof.
- For a guest, a generation with someone alive says only that it is reserved.

A filter above the list keeps one kind of question and goes into the address as the value of the window, such as `?questions=parents`. `question-section.ts` lists the kinds.

The places to search are suggestions that come from the places and the years of the family. These optional fields of `data/family.json` improve them:

- `personIds` of a hypothesis, the people it is about
- `records` of a place, the collections that a source confirms for it
- `researchIds` of a person, the older names under which finds about them were stored

The whole family sees the questions, what is known, and the hypotheses. Only an administrator sees the prompt for the agent and the finds, and `/api/research` answers only an administrator. The page builds the prompt from what the person already receives, so it holds nothing secret.

What an administrator finds is a new key, `research-find:<question>:<moment>:<id>`, and never changes the tree by itself. It waits until the `updates` list has a later entry about that person: whose `subject` is that person, a document that they own, or a hypothesis about them.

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

## Discoveries

The discoveries are the second tab of the stories window, at `?stories=discoveries,<topic>`. The topics are `cases`, `records`, `slavery`, and `work`, and it opens on the records. A topic without content does not appear. The old `?discoveries=<topic>` still opens it.

The page computes what the fields of `data/family.json` can tell, in `source/client/discoveries`, so a new person or fact appears by itself. The records are the longest life, the longest marriage, the most marriages, the youngest marriage, the most common name, the city with the most people, and the oldest birth and document.

The cases it computes are siblings born on the same day, the widest age gap of a couple, marriages of cousins, births outside Brazil, and the details whose label starts with `Apelido`, `Cargo`, `Formação`, `Posto militar`, or `Profissão`. Only the dead enter, except in the nicknames, which a guest receives only for the dead.

A detail starts with what the card shows: `Capitão (source).`, `Lavrador (source).`, or `Name. Who told it.`, with `, provável` after a nickname that nobody confirmed. A person enters by the highest rank that opens a sentence, in the order of `militaryRanks`.

A document about slavery, prisons, or lawsuits that no item cites appears in a last card of its section, until someone reads it and writes the item. `recordRemarks` adds a sentence or a warning to a record while `subjectId` holds it, and leaves with the holder.

The build adds what `record` of the documents can tell, in `source/family-file/recorded-discoveries.ts`: the houses with enslaved people and who moved from one to another, the couple with the most children, the priests of the family, and the names that match the feast of the birth. The guests receive these items, and never `record`.

A case that needs an explanation, such as an arrest, a lawsuit, or a raid, is in `matters` of `record`, with its `kind`, a `text`, and the `placeId` and `year` when they are not those of the document. The build adds the name, the age, the place, the year, and the doubt about who the person is. A text of the kind `slavery` joins the house whose owner it names in full.

An item of `discoveries` tells what no document or field can hold, such as a nickname that only a book tells. Its `topic` chooses the tab and the section. The build refuses an item about someone who is alive or not in the tree, one with an unknown document, and a crime or an item about slavery without a person and a document.

The topic `crime` also holds arrests and arrest orders, and the text says which one the document tells. Being named in a case, as a victim, a witness, or a party, is not a crime. While there is no item with the topic `crime`, the section says that none was found.

A card warns by itself when the way from the viewer to one of its people has a probable link. The number of children is written and not computed, because the tree does not hold every child.

A guest receives only the items whose texts name nobody alive, without the documents that are closed to guests, and does not see the empty section of crimes or the oldest document, which may be closed to them.

## Glossary

The window `?glossary=<word>` explains the old words of the documents, in alphabetical order. The words and their meanings are in the files of `source/client/texts` that end with `-words.ts`, one for each subject. Each meaning was checked in an old dictionary or in a historical study, and a new one needs the same.

- `word` is the title, and its id in the address comes from it. `forms` has the plurals, the old spellings, and the abbreviations. The search of the site already joins many old spellings, so most of them need no form. An abbreviation such as `Alf.s` only matches with its period.
- `ordinaryPhrases`, in `glossary-texts.ts`, has the phrases in which a word of the list means something else.
- `source/client/glossary/glossary-uses.ts` finds in which documents and person sheets each word appears, and how the papers spell it. Nobody writes that. A word that appears nowhere leaves the list, so a guest only sees the words of what is open to them.

In the person sheet and in each text of a document, the first time of each word has a dotted line, and a press explains it there. Names that are links stay as they are.

## Book

The page writes the book as a PDF on the device of the visitor, with `pdf-lib`, which loads only then. The book has the same people, facts, stories, notes, and documents as the page, of whoever is alive too, by decision of the family. The PDF leaves the protection of the sign-in, so whoever saves it chooses who receives it.

The first screen shows the pages of the book in order, drawn in `source/client/scenes/book-preview`. The pages of a part that leaves go to its row, and the others come together. The cover, the tree, and the generations always enter, so no book is empty.

A line joins the pages of a part above its name and its page count. A touch on a page opens it large. A touch on a choice in the middle of a move starts from where each page is, with the speed it has, and goes to the last choice. A new `BookPart` needs its place in `bookOrder`, its names in `book-choices.ts` and `part-label.ts`, and its pages in `samples.ts`.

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

The window `?people` lists everyone in the tree by name. Its value holds the filters, separated by commas: a branch, `living` or `deceased`, a level of `LinkLevel`, and `no-date`, `no-document`, or `no-photo`. A guest does not have the filter of what is missing. What a person types in the search does not go into the address.

The filter `?confirmation` takes one or more of the same levels, as in `?confirmation=document,family`. With every level chosen, nothing is filtered and the address has no value.

The level of a person is the weakest link on the way to the visitor, the same way that the sheet shows, and `source/client/family/path-level.ts` works it out.

Who came in by marriage takes the weaker of the level of the partner and the proof of the marriage. A union without a proof of its own follows the origin of the person who came in, and is never less than told by the family.

For a guest, the living have no level, and the links to them stay out of the count: the level then speaks only of the links that the guest can see.

The canopy, the lines, and the fan dim who does not match, and the canopy opens the limbs on the way to who does. The generations, the map, and the 3D tree leave them out. The family view has no filters. The list of people filters by the same level.

## Photos of people

Each person has at most one photo, and `?photo=<person>` shows or changes it. The Worker accepts a photo, or its removal, only from the e-mail linked to that person in the access window, or from an administrator. An e-mail without a link changes no photo. The page hides the buttons, but the Worker decides.

The device crops the photo and sends a JPEG of 640 by 640 pixels. The Worker refuses anything else, or more than 400 kB, and takes out the segments that may tell where and when it was taken.

The photo stays in Workers KV as `person-photo:<person>`, and never in this repository. Its metadata holds a version, which is part of the address, so the browser keeps a photo for a week and still shows a new one at once.

A guest receives no photo, not even of who died: the Worker answers 403 to the list and to each photo. The initials stay under the photo, and appear when there is none or when it does not load. The book, the shared picture, and the 3D tree use only the initials.

## Home screen app

The page opens as an app from the home screen of a phone. The build writes `manifest.webmanifest`, and the page asks for it with credentials, because Cloudflare Access answers any other request with the sign-in page.

Safari asks for the icon of the home screen without cookies, so Access would refuse it. The build puts that icon inside the page as a `data:` address, and no file has to be open to visitors.

The app keeps nothing for use without a connection, and it has no service worker. These parts change only inside the app:

- The page covers the whole screen, and `env(safe-area-inset-*)` keeps the buttons away from the edges.
- A link with `data-file` opens the share sheet with the file, because a download there may leave the person in a viewer without a way back.

When a request finds that the session has ended, a notice offers to sign in again, in the browser too. It loads the page again, and Access asks for the account.

iPhone copies the cookies of Safari when the icon is added. After that the app has its own, so its sign-in ends on its own time.

## Export

The window `?export` lists the ways to take the tree. Each one opens in the same window, with a value of its own: `file`, `image`, and `print`. The list is `source/client/export/export-options.ts`, and a new way is one more entry there. A guest sees every entry, and those that are only for the family are closed with a lock. The old address `?share` opens the picture.

The page makes each file on the device of the visitor from the same family as the page, so nothing goes to the server.

### Tree to print

`?export=print` draws the tree of who the page starts from in the model that the person chooses: the nearest ancestors, every ancestor in rings, and the whole family. The person also chooses the paper, from A3 to A1, and receives a PDF with 3 mm to cut off on each side. Whoever is alive appears with the name and no date, because a frame hangs where visitors see it. A probable link is a dashed line, with a legend.

- `source/client/scenes/print-tree/` turns each model into plain shapes. The canvas of the preview and the PDF draw the same shapes, so they never differ.
- Letters are outlines from `letters.json`, taken from EB Garamond, which has the Open Font License. The print shop needs no font.
- `print-worker.ts` writes the PDF away from the page.
- The models and the letters load only when the person asks for them.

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

A window with something to say has a value, such as `compare`, `document`, `dossier`, `edit`, `export`, `hypothesis`, `kinship`, `people`, `photo`, `questions`, `suggestion`, `suggestions`, and `tree-3d`. The others have none, such as `appearance`, `archive`, `book`, `calendar`, `dates`, `failures`, `history`, `notifications`, `recollection`, `timeline`, `tour`, and `week-summary`.

`source/client/app/open-windows.ts` lists every name. Nothing that a person types goes into the address.

The map writes what it shows under names of its own: `era` for the years, `place` for one place, `route` for the path of one person, and `places` and `off-map` for its two lists. A place needs an entry in `places` of `data/family.json`, with its position, before the map can show it. A city that has none leaves its events off the map.

The old name `mysteries` still opens `questions`, and `documents` and `sources` still open `archive`, which holds the pictures of documents, the references without a picture, and the links.

The page takes an unknown name or value out of the address without a new entry in the history, and opens as if it was not there. A visit to a path that does not exist goes to the first page. A missing picture or API path still answers with an error.

## Access

The Worker answers nothing, not even a picture, before it checks two things: the token that Cloudflare Access sends with each request, and whether the e-mail in that token may enter. These variables of the Worker, set in Cloudflare, turn it on:

| Variable                | Value                                                        |
| ----------------------- | ------------------------------------------------------------ |
| `ACCESS_ADMINISTRATORS` | The e-mail of each owner of the site, separated by commas    |
| `ACCESS_AUDIENCE`       | The AUD tag of the Access application that covers the Worker |
| `ACCESS_TEAM_DOMAIN`    | The team domain, with `https://`                             |

Without `ACCESS_AUDIENCE` or `ACCESS_TEAM_DOMAIN` the site stays closed to everyone. With an empty list, only the owner enters. `keep_vars` in `wrangler.json` keeps the variables on every deploy.

The owner opens the menu of the page and chooses the access item to add or remove an e-mail, or to link an e-mail to a person of the tree. The list and the links live in Workers KV, so no e-mail is in this repository, and a removal takes up to about a minute to reach every location.

The window opens on the list. `?access=new` shows the form for a new e-mail, and `?access=<id>` shows one person, where the id is the start of the digest of the e-mail, so the address never holds an e-mail. The person of an administrator is chosen once, and the Worker refuses to link it to another e-mail.

Each e-mail enters as family or as a guest. An administrator is always family, and so is an entry without a `kind`. A guest entry may hold `expiresAt`, and the Worker refuses the guest from that instant on. A guest entry with an end that cannot be read is refused too, and so is an entry that is not a JSON object.

A new invitation lasts 1, 3, or 7 days, and the Worker refuses a longer one or one without an end. An older entry keeps its term until an administrator changes it.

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

### Administrators

Only the owner gives and takes the role of administrator, in the access window. The Worker keeps it in Workers KV (`access-administrator:<email>`), and only for a family e-mail linked to a person. It goes away with the link or the family access.

| What                                       | Owner | Administrator                | Family             |
| ------------------------------------------ | ----- | ---------------------------- | ------------------ |
| Edit records, answer suggestions and finds | All   | Own branches                 | No                 |
| See the history of the tree                | All   | Own branches                 | No                 |
| Undo a change                              | All   | Only their own               | No                 |
| Hear news, in the bell and by e-mail       | All   | Own branches                 | Own branches       |
| Open a reserved document                   | All   | When the document cites them | When it cites them |
| Access, levels, deletion of suggestions    | All   | No                           | No                 |

The branches of a person come from the blood. Who only married into the family has the branches of the partner, or of the children. The login decides, never the person that the page is seen as.

### Reserved documents

A document whose owner is alive starts reserved, and `isReserved` in the data says otherwise. The owner changes the level in the document itself, and `document-levels` in Workers KV keeps the choice.

The build writes a lock in the place of each reserved document, with only its kind, year, and owners, and leaves its pictures and its address out of the page. The Worker sends the text and the pictures only to the owner and to the people cited in the document. When a document is reserved after the build, the Worker takes it out of the page before it sends it. The book, the export, the comparison, and the dossier leave locked documents out.

`access-rules.json`, `document-texts/`, `email-news.json`, `site-version.txt`, and `tree-watch.json` hold what the Worker needs for these decisions, and it answers 404 to anyone who asks for them.

### News by branch

The page no longer carries the `updates` of the data. The Worker sends each person the ones about their branches, and about a reserved document only to who may open it. An update without a `subject` goes to everyone, so give one to every update about a person or a document. The page itself hides the notice of a change made in the page for another branch, because the tree needs that change anyway.

### What only an administrator sees

A badge with a lock marks each screen, or part of one, that the server gives only to an administrator, and the items that open them stay together at the end of the menu, each with a lock.

The page adds them only after the server says that the person is an administrator, so the page that anyone else receives does not have it. `adminBadgeTexts` in `source/client/texts/access-texts.ts` holds the text, which changes when there is more than one administrator. Put the badge only where the Worker refuses the others.

### What a guest receives

The build writes two pages: `dist/index.html` for the family and `dist/guest/index.html` for guests, which `source/client/guest/guest-family.ts` reduces before anything is written. With changes in the tree, the Worker reduces the changed family in the same way.

The Worker gives a guest only the second page, the scripts, styles, and icons, and the pictures of documents that `source/client/guest/open-documents.ts` lists. Every other file answers 404, and every route of the API but `GET /api/access` and `POST /api/site-failures` answers 403.

- Someone alive appears with the name and the place in the tree, and nothing else.
- Nobody appears with a photo, alive or not.
- A text about someone who died is left out when it names someone alive, a person outside the tree in a recent generation, or a personal number.
- A document appears only when its picture was reviewed and listed, and nobody alive is in it. A new document stays hidden from guests until someone reads the whole picture and adds its id to the list.

The family can open `/guest/` to see the page of the guests. The build stops when that page is missing or shows a private text.

Whoever has a link is recognized as that person on any device, and the server tells each visitor only their own link. A link alone lets nobody in.

The policy of the Access application still decides who can sign in at all. To let the list alone decide, use the Allow action with the Everyone rule there, and only after this Worker is deployed.

## Previews

Workers Builds runs `wrangler preview` for each branch other than `main`. The `previews` block of `wrangler.json` gives the previews their own KV namespace, so they never write in the one of the site. Previews do not inherit the variables of the site. Without `ACCESS_AUDIENCE` and `ACCESS_TEAM_DOMAIN`, a preview answers every request, also for pictures, with the closed page.

## Deployment

This repository deploys nothing by itself yet. `pnpm run deploy` runs `wrangler deploy`, which builds first, and it needs `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`.

After a deploy, `pnpm run build` followed by `pnpm run check:site` compares the published site with `dist`. It checks that the page and every file are the ones of the build, that the page asks search engines to stay away, that the list of suggestions is closed, and that an empty suggestion is refused. It stores nothing. To undo a deploy, run `pnpm exec wrangler rollback`.
