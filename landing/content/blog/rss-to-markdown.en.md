---
title: Export a weekly RSS reading list to Markdown with Node.js
description: Read seven calendar days of local subscriptions and write a checklist with links to the original articles.
date: 2026-11-30
---

A short checklist can be more useful than copying full stories into your notes. This script reads active subscriptions, deduplicates IDs and skips non-HTTP links. Private HTTPS URLs can still contain access parameters. Review the file before sharing.

## Generate the file

Save the code as `weekly.mjs` and run `node weekly.mjs` in an empty directory. The write stops if the destination already exists, protecting previously checked items.

```js
import { writeFile } from "node:fs/promises"

const links = new Map()
for (let offset = 0; ; offset += 100) {
  const url = new URL("http://127.0.0.1:18473/api/items")
  url.search = new URLSearchParams({
    days: "7", subscribed: "1", limit: "100", offset: String(offset)
  })
  const response = await fetch(url)
  if (!response.ok) throw new Error("HTTP " + response.status)
  const { items, hasMore } = await response.json()
  for (const item of items) {
    if (!URL.canParse(item.url)) continue
    const link = new URL(item.url)
    if (!["http:", "https:"].includes(link.protocol)) continue
    const title = (item.title || link.host).replace(/[\[\]<>\r\n]/g, " ")
    links.set(item.id, "- [ ] [" + title + "](<" + link.href + ">)")
  }
  if (!hasMore) break
}
await writeFile("weekly.md", [...links.values()].join("\n"), { flag: "wx" })
console.log(links.size)
```

## Check the output

`days=7` includes today and the previous six calendar days on the service host. The script fetches 100 entries per page until `hasMore` is false. Your checklist may be shorter than the API count because it excludes mail links, invalid URLs and repeated IDs.

For a topic-specific export add `q: "SQLite"` to the search parameters. Archive last week’s file under its date before generating the next one. For an annotated version, see [assembling a weekly digest](/en/blog/curate-feeds-for-content-pipeline).
