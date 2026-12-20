---
title: 把 RSS 转成 JSON API，分页读取并按关键词查询
description: 对比 /api/feed 和 /api/items，用一段 Node.js 脚本从本地订阅库提取可复用的文章列表。
date: 2026-10-05
---

假设你在做一个只展示标题和链接的内部看板。先在本机抓取一条信源，把搜索和分页交给本地库，就不必让每个页面访问者都请求上游。

## 选择接口

| 用途 | 地址 | 关键返回字段 |
| --- | --- | --- |
| 按已订阅来源展示 | `/api/feed?limit=20` | `sources`、`items`、`hasMore` |
| 从历史库搜索 | `/api/items?q=SQLite&limit=20` | `items`、`total`、`hasMore` |
| 给阅读器订阅 | `/rss?search=SQLite` | RSS 2.0 XML |

`/api/feed` 只选当前配置的信源，每页最多 200 条。`/api/items` 允许查询归档内容，每页最多 500 条，加 `subscribed=1` 可限定当前信源。

## 读取前两页

把代码保存为 `read.mjs`，启动服务后运行 `node read.mjs`。按需要换掉关键词。只输出看板需要的字段，避免把完整的信源配置带给访问者。

```js
const url = new URL("http://127.0.0.1:18473/api/items")
url.searchParams.set("q", "SQLite")
url.searchParams.set("limit", "20")
const results = new Map()
for (const offset of [0, 20]) {
  url.searchParams.set("offset", String(offset))
  const response = await fetch(url)
  if (!response.ok) throw new Error("HTTP " + response.status)
  const { items, hasMore } = await response.json()
  for (const { id, title, url } of items) results.set(id, { title, url })
  if (!hasMore) break
}
console.table([...results.values()])
```

`id` 用于合并重复结果，`url` 是文章链接。`source_url` 标识上游信源，可能带有敏感参数，不适合作为公开链接。若要分多页处理不断更新的库，在批次开始时固定 `until`，并用 ID 做幂等写入。

如果看板需要实时刷新，参阅 [SSE 事件与增量同步](/zh-CN/blog/rss-live-updates)。
