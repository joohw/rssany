---
title: Run a new RSS pipeline on articles already in storage
description: Backfill a tag or translation by ID or by source, then verify the job without pulling the site again.
date: 2026-10-26
---

Ordinary pulls run the pipeline for newly inserted IDs. A forced pull visits the upstream source again, but existing GUIDs still represent old articles. A pipeline rerun selects records from storage directly.

## Test one ID

Find an article ID with `GET /api/items?limit=5` and check available steps with `GET /api/pipeline`. This example assumes the [custom tag rule](/en/blog/custom-rss-pipeline) is installed. Replace the placeholder and POST this JSON to `/api/pipeline/run` on the local service.

```json
{ "itemIds": ["YOUR_ITEM_ID"], "stepIds": ["sqlite-tag"] }
```

HTTP `202` means the job was queued. Use the returned ID with `GET /api/tasks/your-task-id`. Read the article again after completion and verify the tag. Back up first. A filter that returns `null` can remove a stored article during a rerun.

## Expand to one source

The same endpoint accepts this alternative request. Select either `sourceRef` or `itemIds`. Set time bounds and keep the first batch small to measure runtime and any model costs.

```json
{
  "sourceRef": "https://techcrunch.com/feed/",
  "since": "2026-10-01T00:00:00Z",
  "until": "2026-10-08T00:00:00Z",
  "limit": 10,
  "stepIds": ["sqlite-tag"]
}
```

Compare `selected`, `processed`, `updated`, `dropped` and `missing`. If nothing was selected, check the source and dates. For processed rows with unchanged fields, inspect the step’s own skip rules. For example, the built-in translator skips an existing Chinese translation.
