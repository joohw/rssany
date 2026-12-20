---
title: Self-host an RSS service with RssAny and subscribe to your first feed
description: Install RssAny with npm, verify the local service and trace one article from the source to your reader.
date: 2026-07-13
---

Use a computer that can stay online when feeds are due. This walkthrough uses RssAny 0.5.x with Node.js 22. Check `node -v` and `npm -v` first. Browser-based collectors also need an available Chrome or Chromium installation.

## Start the service

```bash
npm install -g rssany
rssany start
rssany status
```

Open `http://127.0.0.1:18473/api/server-info` locally. A response containing `port` and `pid` confirms that HTTP is ready. If startup reports a different port, change it in the remaining examples. Open the root address to finish initialization.

## Test a standard feed first

Find `https://techcrunch.com/feed/` in Sources and add it only if missing. Pull it once and inspect two addresses.

1. `http://127.0.0.1:18473/api/feed?limit=3` returns JSON. The `sources` list shows configuration, while `items` contains collected articles.
2. `http://127.0.0.1:18473/rss?subscribed=1&limit=20` returns RSS XML. Find a familiar article, then add this URL to a reader running on the same computer.

If the XML looks right but a phone cannot subscribe, check where the reader fetches feeds. On a phone, `127.0.0.1` points to the phone itself. A cloud reader cannot use that address to reach your computer either. Keep management endpoints on a controlled network.

## Verify persistence

Record the output of `npm prefix -g`. A global installation normally keeps data under `var/rssany` in that directory. Stop the service with `rssany stop`, run `rssany start` again and check that the same source and article are present. If you use a custom user directory, supply it consistently for start, stop and status.

Next, [subscribe to a web page](/en/blog/website-to-rss) or [back up your collection](/en/blog/rssany-backup-restore).
