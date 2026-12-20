---
title: Write a JavaScript RSS collector for an announcements page
description: Extract titles, resolve relative links and detect a broken selector before scheduling a web source.
date: 2026-09-07
---

Assume you manage a page at `https://example.org/announcements` with entries like this. Replace the teaching URL and selector with one you are authorized to collect.

```html
<article><h2><a href="/posts/42">Release 42</a></h2></article>
```

## Start with one selector

Create `announcements` in Collectors or save `announcements.rssany.js` in the active user directory’s `collectors` folder. Match the filename to the exported ID. Selecting only links under article headings keeps navigation and pagination out of the feed.

```js
export const id = "announcements"
export const listUrlPattern = "https://example.org/announcements"

export async function fetchItems(url, ctx) {
  const { html, finalUrl } = await ctx.fetchHtml(url)
  const root = ctx.deps.parseHtml(html)
  const entries = new Map()
  for (const a of root.querySelectorAll("article h2 a[href]")) {
    const title = a.textContent.trim()
    const href = a.getAttribute("href")?.trim()
    if (!title || !href || href.startsWith("#")) continue
    const target = new URL(href, finalUrl)
    if (target.protocol !== "https:") continue
    const link = target.href
    entries.set(link, { guid: link, title, link, pubDate: new Date() })
  }
  if (!entries.size) throw new Error("No announcement links found")
  return [...entries.values()]
}
```

Resolving against `finalUrl` handles redirects. A `Map` removes repeated links within the page. A stable `guid` identifies a returning announcement across pulls. If the publisher offers permanent article numbers, prefix them with the site name and use those IDs.

## Test the rule before scheduling

Append the real list URL to the local `/admin/parse/` route. Confirm that `collectorId` is `announcements`. The sample should yield one entry titled Release 42 with a link ending in `/posts/42`. Test a duplicate link and an empty list. An explicit error on an unexpectedly empty page makes selector changes easier to spot.

Then [configure the source](/en/blog/rssany-collector-and-source-setup). For detail pages, [check full-text extraction](/en/blog/full-text-rss) first.
