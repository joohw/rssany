---
title: Tag RSS articles with a small JavaScript pipeline
description: Label stories mentioning SQLite in the title, preserve existing tags and make repeated runs predictable.
date: 2026-10-19
---

For a column that includes every headline mentioning SQLite, a string match is sufficient. Putting it in a pipeline lets different collectors share the same editorial rule.

## Write an idempotent step

Save this module as `pipelines/sqlite-tag.rssany.js` in the active user directory or use the local pipeline editor. Review the source first because these scripts execute locally.

```js
export default {
  id: "sqlite-tag",
  name: "SQLite → database",
  process(item) {
    if (!/\bSQLite\b/i.test(item.title)) return item
    const tags = new Set(item.tags ?? [])
    tags.add("database")
    return { ...item, tags: [...tags] }
  }
}
```

Spreading the item retains the GUID, link and extension fields. The `Set` prevents duplicate tags. Return the original item on a miss. Returning `null` drops the item, which is a very different outcome.

## Place it in the sequence

Enable `sqlite-tag` in the pipeline arrangement. If it runs before `tagger`, the built-in tagger skips stories already tagged by the rule. Put the rule after the model step to preserve model suggestions and add the deterministic label.

## Test three cases

| Input | Expected tags |
| --- | --- |
| SQLite release, no tags | `database` |
| SQLite tuning, tagged `news` | `news` and `database` |
| Storage weekly, tagged `news` | `news` only |

Check `/api/items?tags=database` locally. Run the same item again and verify that `database` appears once. To process existing records, [rerun a single pipeline step](/en/blog/reprocess-rss-items).
