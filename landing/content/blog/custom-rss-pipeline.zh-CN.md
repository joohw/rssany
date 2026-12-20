---
title: 用 JavaScript 给 RSS 文章打标签，无需调用模型
description: 编写一个可重复执行的流水线步骤，把标题中明确提到 SQLite 的文章标为 database，并保留已有标签。
date: 2026-10-19
---

如果编辑规则是「标题中出现 SQLite 就进入数据库专栏」，简单的字符串匹配就能解决。把规则写进流水线，可以让不同采集器输出的文章共用一套处理逻辑。

## 编写可重复执行的步骤

把以下模块保存为当前用户目录中的 `pipelines/sqlite-tag.rssany.js`，或在本机流水线管理界面保存同一段代码。用户脚本会在本机执行，需要先审阅源码。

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

这里保留原对象的 GUID、原文链接和其他扩展字段。`Set` 确保重复执行不会叠加标签。未命中条件时原样返回条目。返回 `null` 会导致条目被丢弃，不能用它表示「跳过打标签」。

## 决定执行顺序

保存模块后，在流水线编排里启用 `sqlite-tag`。放在 `tagger` 前面时，一旦本步骤打上标签，内置标签步骤就会跳过这篇文章。如果希望同时保留模型建议的标签，把这段规则放到它后面。

## 用三种输入验收

| 标题和初始标签 | 预期结果 |
| --- | --- |
| SQLite 3 发布，无标签 | `database` |
| SQLite 调优，已有 `news` | `news` 和 `database` |
| 存储周报，已有 `news` | 仍为 `news` |

用 `/api/items?tags=database` 检查命中结果。对同一篇文章再执行一次，应当只有一个 `database`。历史数据可以[选择单个步骤重跑](/zh-CN/blog/reprocess-rss-items)。
