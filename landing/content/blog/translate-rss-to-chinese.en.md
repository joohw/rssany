---
title: Translate English RSS articles into Chinese while keeping the originals
description: Configure tagging and translation, compare two feed URLs and diagnose articles that stay in English.
date: 2026-10-12
---

A reader can use a Chinese view for quick scanning and return to English for technical quotations. Both views refer to the same stored article.

## Start with one short article

Configure a model provider in settings. Make sure the selected material can be sent to that provider. Begin with a short public English article whose body is present. For automatic classification, create a small set of distinct system tags first.

Add tagging and translation in the pipeline editor. This fragment illustrates their order. Preserve any other steps you already use.

```json
{ "pipeline": { "steps": [{ "id": "tagger" }, { "id": "translator" }] } }
```

## Compare the same item

```text
http://127.0.0.1:18473/rss?subscribed=1&limit=20
http://127.0.0.1:18473/rss?subscribed=1&limit=20&lng=zh-CN
```

Match entries by GUID. The `lng=zh-CN` parameter selects stored translations. Opening the URL does not trigger translation. Inspect `translations` for a `zh-CN` entry in `/api/items?limit=5` on the host.

## Why some items stay unchanged

- The built-in `tagger` skips tagged articles and needs a nonempty system tag list.
- The `translator` skips existing Chinese translations and text it identifies as Chinese. It truncates the body supplied to the model at 6,000 characters. Check quotations against the original.
- Enabling a step does not backfill the archive. [Rerun one saved item](/en/blog/reprocess-rss-items) before processing a larger batch.

If the source text itself is just a teaser, [check full-text extraction](/en/blog/full-text-rss) first.
