---
title: Why an RSS article appears twice and how to check its GUID
description: Distinguish duplicate source entries, cross-posts and repeated deliveries before changing your collector.
date: 2026-08-31
---

A publication’s feed and a Hacker News submission can link to the same article. One represents the story, the other a discussion. They can carry different dates and useful context.

## Find both records

Replace SQLite with a distinctive word from the title in this local query.

```text
http://127.0.0.1:18473/api/items?q=SQLite&limit=20
```

Compare `id`, `url`, `source_url` and `pub_date`. RssAny stores the item’s `guid` as its database ID. The standard feed collector prefers the upstream GUID and otherwise derives one from the link. The Hacker News collector uses the submission number.

## Interpret the differences

- **Same source and link, different IDs.** Inspect the publisher’s GUID across pulls. In a custom collector use a stable article key with a site prefix. A fetch timestamp changes every time.
- **One source, different URL parameters.** Remove only known tracking parameters. Keep parameters that select an article or language.
- **Different sources, same story.** A briefing can group results by canonical URL while retaining both references.
- **One stored row, two notifications.** Check whether the receiver appends every delivered batch. Update by GUID as described in [webhook delivery](/en/blog/rss-webhook-delivery).

After a collector change, pull the same story twice. Its ID should stay stable and the row count should stop growing. Then make sure a genuinely new article still gets its own row.
