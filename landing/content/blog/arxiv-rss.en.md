---
title: Follow arXiv papers with a subject feed and a keyword watch
description: Keep the full cs.AI feed and build a focused reading list over stored titles and abstracts.
date: 2026-09-28
---

For a research watch on retrieval, keep the subject feed intact. Filtering a local view lets you revisit saved abstracts when your research question changes.

## Check the subject feed

Find `https://rss.arxiv.org/rss/cs.AI` in Sources. If the default entry is present, adjust its schedule there. Pull once and verify titles, abstracts and links to the original records. Use a subject feed as the source rather than an individual PDF.

## Compare two subscriptions

The first URL selects recent entries from this feed. The second searches those entries for `retrieval`. The encoded source address stays inside one query parameter.

```text
http://127.0.0.1:18473/rss?ref=https%3A%2F%2Frss.arxiv.org%2Frss%2Fcs.AI&limit=50
http://127.0.0.1:18473/rss?ref=https%3A%2F%2Frss.arxiv.org%2Frss%2Fcs.AI&search=retrieval
```

Compare the titles. If relevant papers commonly use the abbreviation RAG, try `retrieval%20OR%20RAG` as the search value. To measure the contribution of each term, use `q` with `/api/items` and compare `total`.

## Inspect omissions every week

Sample ten papers from the broader feed and mark the ones you wanted. Review the wording in missed papers before revising your query. Keep the original URL and date for similar versions. Check the paper itself for experimental details missing from the abstract.

Then [export a Markdown list](/en/blog/rss-to-markdown) or [create a briefing with citations](/en/blog/rss-mcp-daily-briefing).
