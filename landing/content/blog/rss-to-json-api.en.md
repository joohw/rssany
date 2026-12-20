---
title: Read RSS as JSON with a paginated local API
description: Choose between /api/feed and /api/items, then read two pages of search results with Node.js.
date: 2026-10-05
---

For an internal dashboard that needs titles and links, pull each source into RssAny first. The dashboard can then search local records without making every visitor fetch upstream feeds.

## Pick the endpoint

| Task | Request | Response |
| --- | --- | --- |
| Current subscriptions | `/api/feed?limit=20` | `sources`, `items`, `hasMore` |
| Search the archive | `/api/items?q=SQLite&limit=20` | `items`, `total`, `hasMore` |
| Subscribe in a reader | `/rss?search=SQLite` | RSS 2.0 XML |

`/api/feed` restricts results to configured sources and caps a page at 200 items. `/api/items` searches history with a maximum of 500 items per page. Add `subscribed=1` to limit it to active sources.

## Read up to two pages

Save this as `read.mjs` and run `node read.mjs` with the service running. Change the search term to suit your archive. Only the fields needed by the dashboard are printed.

```js
const url = new URL("http://127.0.0.1:18473/api/items")
url.searchParams.set("q", "SQLite")
url.searchParams.set("limit", "20")
const results = new Map()
for (const offset of [0, 20]) {
  url.searchParams.set("offset", String(offset))
  const response = await fetch(url)
  if (!response.ok) throw new Error("HTTP " + response.status)
  const { items, hasMore } = await response.json()
  for (const { id, title, url } of items) results.set(id, { title, url })
  if (!hasMore) break
}
console.table([...results.values()])
```

Use `id` to reconcile repeated results. The article link lives in `url`. A `source_url` can contain sensitive parameters and should stay private. For larger exports, set a fixed `until` at the start of the batch and use ID-based updates.

For a dashboard that reacts to new articles, see [SSE and incremental refresh](/en/blog/rss-live-updates).
