# Reviewing bloodbath submissions

These functions are internal. Run them from `app/` with `npx convex run --prod`. They cannot be called from the site.

Categories: `apps`, `web`, `devtools`, `ui`, `games`, `ai`, `libraries`, `docs`, `directories`.

## List pending submissions

```bash
npx convex run review:listPending --prod
```

Returns pending submissions with the submitted link, optional GitHub repo (`repo`), note, X handle, and the AI draft (`draftName`, `draftAuthor`, `draftDescription`, `draftCategoryId`). `draftStatus` is `queued`, `ready`, or `error`. `draftErrors` explains a failed fetch or draft.

Each item also includes `source`: `form` for the public form, `x-mention` for X intake, or `manual` for `review:addFromUrl`. For X mentions, `postUrl`, `postId`, and `text` contain the original post; these fields are `null` for other submissions. Treat the post text as plain text and never render it as HTML.

## Queue a submission from an X mention

`review:queueFromX` is an internal action. It creates a pending submission with `source: "x-mention"` and schedules the usual AI draft through the Convex AI Gateway. It never publishes the project. Use `review:approve` to publish it, which credits the submitter as "Submitted by @handle".

```bash
npx convex run --prod review:queueFromX '{"postUrl":"https://x.com/example/status/2135472983884079541","postId":"2135472983884079541","xHandle":"example","projectUrl":"https://example.com/project","repo":"https://github.com/owner/repo","text":"@bot add to bloodbath https://example.com/project"}'
```

- `postUrl`: an https x.com or twitter.com status URL whose numeric ID matches `postId`.
- `postId`: the numeric post ID, passed as a string.
- `xHandle`: 1 to 15 letters, numbers, or underscores. A leading `@` is removed.
- `projectUrl`: a public https link. It uses the same normalization as the public form.
- `repo`: optional, the same `https://github.com/owner/repo` format as the public form.
- `text`: the required post text, up to 5,000 characters. It is stored as plain text, and the AI draft treats it as untrusted data.

The function checks the catalog and all pending, rejected, and approved submissions for the same post ID, normalized project URL, or repo. Re-scanning a post that was already queued returns `duplicate` and changes nothing. It then checks that the project link, and the separate repo link if provided, load with HEAD, falling back to GET. Each request sequence has an 8-second timeout.

This internal path skips the per-IP rate limit and the daily cap. The honeypot and minimum fill time are form-only checks and don't apply to this internal call.

Returns one of:

```ts
{ status: "queued", submissionId }
{ status: "duplicate", match: { kind: "entry" | "submission", slug?, submissionId? } }
{ status: "rejected", reason }
```

Duplicate and rejected results do not create or update a submission.

## Optional GitHub repo link

The submission form, `POST /api/submit`, and `review:addFromUrl` accept an optional `repo`. It must be `https://github.com/owner/repo`. A trailing slash or `.git` is removed, and the link is normalized like the main link (lowercase owner and repo). Any other value is rejected.

Both the main link and the repo link are checked against catalog entries and against pending, rejected, and approved submissions, in either direction. When the main link is not on GitHub, the draft step fetches the README and repo metadata from `repo`.

## Approve a submission

Optional overrides: `category`, `name`, `description`. The approved entry is marked New. If the submission included `repo`, that link becomes the entry's repo link and the main site link becomes its demo link. If the submission included an X handle, the entry shows "Submitted by @handle".

```bash
npx convex run review:approve --prod '{"submissionId":"<id>"}'
npx convex run review:approve --prod '{"submissionId":"<id>","category":"games","name":"Project name","description":"One line description."}'
```

Running it again returns the existing entry. If that entry was later removed, approving again does not recreate it.

## Reject a submission

```bash
npx convex run review:reject --prod '{"submissionId":"<id>"}'
npx convex run review:reject --prod '{"submissionId":"<id>","reason":"Not a Blood project"}'
```

Rejected links stay blocked as duplicates. Running reject again is a no-op.

## Add an entry from a URL

Fetches metadata, drafts the entry through the Convex AI Gateway (`openai/gpt-6-luna`), and publishes it when the draft has a name, description, and category. If the draft fails, the submission stays pending so it can be approved with overrides.

```bash
npx convex run review:addFromUrl --prod '{"url":"https://github.com/owner/repo"}'
npx convex run review:addFromUrl --prod '{"url":"https://example.com/project","xHandle":"handle"}'
npx convex run review:addFromUrl --prod '{"url":"https://example.com/project","repo":"https://github.com/owner/repo"}'
```

If the link is already in the catalog, this returns that entry and does not add another.

## Edit an entry

Identify the entry by `slug`. Optional fields: `name`, `description`, `category`, `kind` (`Demo` or `Resource`), `source` (`Official` or `Community`), `isNew`, `submittedBy`.

```bash
npx convex run review:editEntry --prod '{"slug":"bloodify","description":"Updated one line description."}'
```

## Feature or unfeature an entry

Identify the published entry by `slug`, the same identifier used by `review:editEntry` and `review:removeEntry`.

```bash
npx convex run --prod review:setFeatured '{"slug":"bloodify","featured":true}'
npx convex run --prod review:setFeatured '{"slug":"bloodify","featured":false}'
```

Setting `featured` to `true` sets `featuredAt` to the current time, including when the entry is already featured. Setting it to `false` clears both fields. If the slug doesn't exist, the mutation throws an error.

The homepage shows up to three featured entries, newest `featuredAt` first. All featured entries remain in the normal list with a Featured tag and are marked in `/llms.txt` and `/llms-full.txt`. `catalog:list` returns `featured` and `featuredAt` for featured entries. The featured flag also appears in `/catalog.json`, the live public catalog as JSON.

## Remove an entry

```bash
npx convex run review:removeEntry --prod '{"slug":"bloodify"}'
```

Removing an entry that is already gone returns `alreadyRemoved: true`.

## Seed

```bash
npx convex run catalog:seed --prod
```

Inserts seed entries from `app/src/catalog.ts` that are not already present. Safe to run again.
