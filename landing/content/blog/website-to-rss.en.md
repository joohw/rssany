---
title: How to turn a website without a feed into RSS
description: Use the Hacker News newest page to test a collector, check article links and choose a subscription URL for your reader.
date: 2026-07-27
---

Start with a page where new links appear. On Hacker News, `/newest` lists submissions in time order. A URL such as `/item?id=…` points to one discussion. A list collector needs the former.

## Inspect three results before subscribing

With RssAny running, open the following address on the same computer. Keep the second `https://` in the path. It belongs to the site being read.

```text
http://127.0.0.1:18473/admin/parse/https://news.ycombinator.com/newest?headless=1
```

Look for `hacker-news-newest` in `collectorId`. Compare three entries in `items` with the titles and destination links on the site. This collector reads submissions. Its summaries may include scores and comment counts. It does not visit every external story.

## Choose how updates happen

For a quick test, put the page after `/rss/`. This URL runs the collection flow. Seeing raw XML in a browser is normal. Look for `<item>` elements.

```text
http://127.0.0.1:18473/rss/https://news.ycombinator.com/newest
```

For scheduled collection, add `https://news.ycombinator.com/newest` in Sources, choose an interval and pull it once. Give a reader on the same computer the URL below. This form reads stored articles. The encoded `ref` holds the complete source address.

```text
http://127.0.0.1:18473/rss?ref=https%3A%2F%2Fnews.ycombinator.com%2Fnewest&limit=30
```

## Repeat the check for your own site

If a different URL returns `generic` in the mode field, inspect its results for ads, navigation links and pinned stories. Different sections of a site can require different collectors. For private pages, use only a local session with permission to view the content.

If titles arrive without bodies, [test full-text extraction](/en/blog/full-text-rss). To keep the list up to date, see [source configuration](/en/blog/rssany-collector-and-source-setup).
