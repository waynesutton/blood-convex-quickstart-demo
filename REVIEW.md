# Reviewing bloodbath submissions

These functions are internal. Run them from `app/` with `npx convex run --prod`. They cannot be called from the site.

Categories: `apps`, `web`, `devtools`, `ui`, `games`, `ai`, `libraries`, `docs`, `directories`.

## List pending submissions

```bash
npx convex run review:listPending --prod
```

Returns pending submissions with the submitted link, optional GitHub repo (`repo`), note, X handle, and the AI draft (`draftName`, `draftAuthor`, `draftDescription`, `draftCategoryId`). `draftStatus` is `queued`, `ready`, or `error`. `draftErrors` explains a failed fetch or draft.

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
