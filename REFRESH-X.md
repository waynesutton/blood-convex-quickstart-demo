# Refresh the homepage X posts

The homepage shows two rows above the catalog: **Popular on X** and **Latest on X**. Each row holds up to 5 posts stored in the Convex `xPosts` table. Refresh them by reading public posts with the X tools, then replacing each set. Do not store an X API token in Convex.

Run commands from `app/`.

## Queries

Use posts from the last 14 days. Exclude reposts and replies. Read every candidate and drop anything that is not about Anomaly's Blood programming language or a project built with it, plus NSFW, spam, and reply noise.

Popular, sorted by relevancy:

```text
url:"github.com/anomalyco/blood" -is:retweet -is:reply
url:bloodbath.sh -is:retweet -is:reply
("blood lang" OR "written in Blood" OR "built with Blood" OR "built in Blood" OR #bloodlang) -is:retweet -is:reply
(url:anoma.ly OR url:"blood-lang.org") -is:retweet -is:reply
from:blood_lang -is:retweet -is:reply
```

Latest, sorted by recency:

```text
url:"github.com/anomalyco/blood" -is:retweet -is:reply
("blood lang" OR "written in Blood" OR "built with Blood" OR "built in Blood" OR #bloodlang OR @blood_lang) -is:retweet -is:reply
(url:anoma.ly OR url:"blood-lang.org") -is:retweet -is:reply
("Blood language" OR "Blood programming language" OR "language called Blood") -is:retweet -is:reply
```

Also fetch the X post URLs already linked from catalog entries, as seeds for the popular row.

Request `created_at`, `public_metrics`, `note_tweet`, and the author fields `name`, `username`, and `profile_image_url`. Use `note_tweet.text` when the post is longer than 280 characters.

Popular means the highest engagement in that window: likes + reposts + quotes. Latest means the newest relevant original posts. Rank 1 is first in the array.

## Replace a set

`replaceSet` deletes the current rows for that set and inserts the new ones. Running it again with the same posts is safe. Pass at most 5 posts. `createdAt` is Unix milliseconds.

```bash
npx convex run xPosts:replaceSet --prod '{"set":"popular","posts":[{"postId":"2137915490198814955","url":"https://x.com/_skris/status/2137915490198814955","text":"Full post text","authorName":"Sai Krishna","authorHandle":"_skris","avatarUrl":"https://pbs.twimg.com/profile_images/..._normal.jpg","createdAt":1798553748000,"likeCount":2502,"repostCount":101,"replyCount":98,"viewCount":341141}]}'

npx convex run xPosts:replaceSet --prod '{"set":"recent","posts":[{"postId":"123","url":"https://x.com/handle/status/123","text":"Full post text","authorName":"Name","authorHandle":"handle","avatarUrl":"https://pbs.twimg.com/profile_images/..._normal.jpg","createdAt":1798673377000,"likeCount":0,"repostCount":0,"replyCount":0,"viewCount":2}]}'
```

Optional fields: `avatarUrl`, `likeCount`, `repostCount`, `replyCount`, `viewCount`, and `fetchedAt`. If `fetchedAt` is omitted, the mutation stores the current time.

An empty `posts` array clears that set, and the homepage hides the row.

## Check

```bash
npx convex run xPosts:list --prod
```
