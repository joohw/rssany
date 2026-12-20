---
title: Troubleshoot an empty RSS feed or a missing update
description: Trace one missing article through the scheduler, collector, database and reader.
date: 2026-09-14
---

Choose one published story missing from your reader. Record its URL and publication time. Use that same article for every check. All paths below are relative to the local service at `http://127.0.0.1:18473`.

## Start with the cheapest checks

| Observation | Next check |
| --- | --- |
| No response from `/api/server-info` | Run `rssany status` and verify the port, directory and startup logs. |
| The source is missing | Check the exact `ref` in `/api/sources` on the active instance. |
| Only manual pulls work | Compare `/api/scheduler/stats` with `/api/sources/pull-status`. |
| A successful job adds nothing | Inspect parsing, repeated GUIDs and filtering steps. |
| The database contains the story but XML omits it | Remove date, keyword and tag conditions and restore them one by one. |

## Trace a single pull

Using a local HTTP client, send this JSON to `POST /api/tasks` with a public test feed. A manual job performs a real pull and can trigger configured processing or delivery.

```json
{ "type": "source-pull", "ref": "https://techcrunch.com/feed/" }
```

Use the returned `taskId` in `GET /api/tasks/your-task-id`. Receiving an ID only confirms submission. For a failed job, check `/api/logs?level=error&limit=20`. For a successful but empty result, check `level=warn` too. Some collectors log a warning and return an empty list.

## Verify the final link

Search for a distinctive word in `/api/items?q=keyword`. If the record exists, look for its link in `/rss?limit=100`. If both contain it, check reader caching and refresh times. Otherwise investigate [duplicate IDs](/en/blog/rss-deduplication) and [browser collection](/en/blog/chrome-collector-troubleshooting).
