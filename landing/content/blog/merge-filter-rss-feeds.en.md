---
title: Combine RSS feeds and create keyword or tag subscriptions
description: Create an inbox, a keyword watch and a tagged collection from the same set of subscriptions.
date: 2026-08-17
---

Suppose you follow technical news, blogs and research feeds but want a dedicated SQLite watch. Build several RSS URLs over the same stored articles. Each URL selects a view without adding another upstream polling job.

## Establish a baseline

```text
http://127.0.0.1:18473/rss?subscribed=1&limit=50&title=Inbox
```

`subscribed=1` restricts results to configured sources. Omitting it can include archived articles from sources you removed. The `title` becomes the channel name and `limit` caps the output at up to 200 items.

## Choose a keyword or a tag

Use `search` to discover articles that mention a term in their text. This feed covers seven calendar days.

```text
http://127.0.0.1:18473/rss?subscribed=1&search=SQLite&days=7&title=SQLite
```

Use `tags` for articles that have already been classified. The next example assumes articles have the tags `database` or `storage` and selects either tag.

```text
http://127.0.0.1:18473/rss?subscribed=1&tags=database,storage&title=Data
```

Folders group sources. Tags belong to articles. Moving a subscription to a Database folder will not tag its history. To isolate a particular source, use `ref` with its URL encoded as a single query value.

## Identify the filter that removes results

Start with `/api/items?q=SQLite&limit=5` to confirm matching articles exist. Add `subscribed=1`, `days=7` and a tag condition one at a time. Watch where `total` falls to zero. Once the selection works, save the final RSS URL in your reader.

For untagged items, see [automatic tagging and translation](/en/blog/translate-rss-to-chinese). To process the same results in a script, use the [JSON API](/en/blog/rss-to-json-api).
