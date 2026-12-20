---
title: Why your RSS reader shows a summary instead of the full article
description: Compare the upstream entry, stored body and published XML to locate the missing text.
date: 2026-08-24
---

Choose one public article you can open and copy a distinctive phrase near the end. Searching for that phrase is more reliable than comparing page sizes because HTML markup varies.

## Compare three views

| Where to look | What to check |
| --- | --- |
| Original RSS or Atom | Does the entry include the final paragraph or just an introduction? |
| Local `/api/items?limit=10` | Match the link and compare `summary` with `content`. |
| Local `/rss?limit=10` | Look for the phrase in that item’s `description`. |

RssAny uses `content` for the RSS description when present and `summary` otherwise. If the XML includes the final paragraph, expand the story in your reader and inspect its display settings.

## Test a single article

Replace the placeholder with an article you have permission to read. A section page usually contains only teasers.

```text
http://127.0.0.1:18473/admin/extractor/https://example.org/articles/story?headless=1
```

Inspect `title` and `content`. A result dominated by navigation may indicate a sign-in page, a consent screen or a body rendered later. This diagnostic runs extraction separately and leaves stored articles untouched.

## Include bodies in future pulls

The feed collector reads content supplied by the feed. A list-only collector can also return just titles and links. If the single-page test works, a custom site collector can call `ctx.extractItem(item)` for selected stories before `fetchItems` returns. Start with a few new articles to keep requests bounded.

Repeat all three checks with a new article. See [building a web collector](/en/blog/custom-web-collector) for a starting point.
