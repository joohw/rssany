---
title: Search your RSS archive by phrase, author and date
description: Start with a remembered term, then narrow results by title, author or a precise time window.
date: 2026-11-23
---

Suppose you read a story about vector search weeks ago. Begin in the local archive without `subscribed=1`. This includes records retained after you removed a subscription.

## Test different query shapes

The `q` value in `/api/items` goes to the SQLite full-text index. These expressions respectively match either term, an exact phrase and a term in the original title. URL-encode each complete expression when passing it to the API.

```text
vector OR embedding
"vector search"
title:SQLite
```

The index also covers stored Chinese translations. Token-based search does not guarantee arbitrary substring matches. Try a distinctive product name or proper noun, then inspect the summaries.

## Bound the time window

Run this Node.js example as an `.mjs` file. It searches October 2026, including the start and excluding the end. Items without a publication date use their fetch timestamp.

```js
const url = new URL("http://127.0.0.1:18473/api/items")
url.search = new URLSearchParams({
  q: '"vector search"',
  since: "2026-10-01T00:00:00Z",
  until: "2026-11-01T00:00:00Z",
  limit: "20"
})
const response = await fetch(url)
if (!response.ok) throw new Error("HTTP " + response.status)
const { total, items } = await response.json()
console.log(total)
console.table(items.map(({ title, pub_date }) => ({ title, pub_date })))
```

The `author` filter accepts a partial name of at least two characters. If a result disappears, remove that filter and check for a pen name, organization name or missing author field. Turn a useful recurring query into a [topic subscription](/en/blog/merge-filter-rss-feeds).
