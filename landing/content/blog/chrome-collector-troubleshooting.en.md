---
title: Why a page opens in Chrome but fails in a scheduled collector
description: Compare visible and headless sessions, page readiness, browser profiles and per-source proxy settings.
date: 2026-11-16
---

A page working in your everyday browser confirms the session and network for that browser. RssAny uses its own browser data. Hold the list URL constant and change one variable at a time.

## Compare the same page

Try this public Hacker News list. The first diagnostic opens a visible browser by default. The second runs headless. Compare `collectorId`, `items` and `effectiveProxy`.

```text
http://127.0.0.1:18473/admin/parse/https://news.ycombinator.com/newest
http://127.0.0.1:18473/admin/parse/https://news.ycombinator.com/newest?headless=1
```

If both lists are empty, check the source URL against the collector’s matching rule. If a visible window shows stories but parsing misses them, watch when the headline links appear. In a collector you maintain, use `waitForSelector` with `ctx.fetchHtml` to wait for a specific element.

## Inspect the service environment

- **Login required.** For a collector with an authentication flow, check login in the collector manager and sign in through the instance’s own window. Keep cookies out of source code.
- **Chrome missing.** Verify the service account can access the executable and inspect `CHROME_PATH` or `CHROMIUM_PATH`.
- **Profile in use.** Check for another instance sharing `CACHE_DIR`. Give concurrent instances separate caches and keep existing browser data intact.
- **Timeouts on selected sources.** Inspect `proxyMode`. Use `none` for direct access, `default` for the configured proxy and `custom` for a source-specific one.

Repeat one manual pull and [follow the task](/en/blog/rss-not-updating) through persistence.
