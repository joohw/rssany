---
title: How to add RSS and web sources to RssAny with config.json
description: Configure two sources, organize them in folders and verify that a running instance picked up your changes.
date: 2026-07-20
---

Check Sources for an existing entry before adding a URL. RssAny includes sample subscriptions. Editing an existing entry avoids scheduling the same address twice.

## Locate the active file

For routine edits, save changes in the web interface. For bulk changes, a global npm installation stores `config.json` under `var/rssany` inside the directory printed by `npm prefix -g`. A source checkout uses `.rssany` in the repository. An explicit `--user-dir` overrides the default.

Back up the file. The example shows only the `sources` section. Merge these entries into your array and keep the rest of your settings. Stop the instance before manual edits and start it again to load the file.

```json
{
  "sources": [
    {
      "ref": "https://techcrunch.com/feed/",
      "label": "TechCrunch",
      "group": ["Technology", "Press"],
      "refresh": "1h"
    },
    {
      "ref": "https://news.ycombinator.com/newest",
      "label": "HN Newest",
      "group": ["Technology", "Community"],
      "refresh": "10min"
    }
  ]
}
```

## What the fields control

- `ref` identifies the source for collector matching and queries. Changing `label` only changes its display name.
- `group` lists a path from parent to child. Both entries appear under Technology. Article tags are separate.
- `refresh` accepts values such as `10min`, `1h` and `1day`. A configured `cron` expression takes precedence.
- Usually you can omit `type`. Its explicit values are `web`, `rss` and `email`. Site collectors match the address against their own rules.

## Verify the change

Open `http://127.0.0.1:18473/api/sources/groups` locally to inspect the folder tree, then pull one source from the UI. Check the names in `sources` and the `sub_title` of each item in `/api/feed?limit=5`. If the source appears but no stories arrive, [trace the pull](/en/blog/rss-not-updating).

For fixed publication times, see [scheduling updates](/en/blog/schedule-rss-updates).
