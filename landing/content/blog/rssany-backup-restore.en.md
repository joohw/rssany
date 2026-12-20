---
title: Move a self-hosted RSS library without losing archived articles
description: Export four parts of the library and verify the restore with a story that has left its upstream feed.
date: 2026-09-21
---

A subscription list tells a new instance what to collect next. It cannot recover articles that have already disappeared upstream. Record the title and ID of an older story as a restore test.

## Save four exports

Open these addresses on the host and save each JSON file. Large libraries need extra memory and free disk space during export.

```text
http://127.0.0.1:18473/api/backup/sources
http://127.0.0.1:18473/api/backup/items
http://127.0.0.1:18473/api/backup/plugins
http://127.0.0.1:18473/api/backup/pipelines
```

`sources` holds source settings, `items` holds history, `plugins` contains collector code and `pipelines` includes scripts and step order. Check `format`, `schemaVersion` and `exportedAt` in each file. Keep these exports private. They can contain credentials, personal articles and executable code.

## Rehearse on an isolated instance

1. Use separate data and cache directories. Keep the original backups intact. Review the JavaScript files before allowing them to run.
2. Restore collectors and pipelines first, then articles and sources. For local API imports, append `/import` to the export path. POST a JSON object with `mode` and `backup`, placing the complete export object in the latter field.
3. Start with `merge`. Reserve `replace` for an intentional overwrite after an independent backup. Check same-name scripts and the final step order.

## Verify before switching readers

Find the old story by title and compare IDs. Pull one public source and check new records, tags and RSS output. Verify model keys, website sessions and proxy settings separately. The four exports do not capture the entire runtime. Avoid having both machines send to the same [webhook endpoint](/en/blog/rss-webhook-delivery).
