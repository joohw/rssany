---
title: 如何在 RSS 历史文章里搜索短语、作者和时间范围
description: 从一个记得的词开始，逐步收窄到标题、作者或日期，找回已经从阅读器首页消失的文章。
date: 2026-11-23
---

你只记得几周前看到过一篇关于向量搜索的文章。先查本地归档，并且暂时不加 `subscribed=1`。这样即使后来取消了订阅，仍有机会找到保留下来的记录。

## 从关键词到精确短语

RssAny 的 `/api/items` 将 `q` 传给 SQLite 全文索引。下面三种查法分别对应任一词出现、短语连续出现、原文标题中出现指定词。将它们作为 `q` 的值，传输时对整个值做 URL 编码。

```text
vector OR embedding
"vector search"
title:SQLite
```

索引也包含已保存的中文译文字段。全文检索按分词匹配，不保证任意中文子串都命中。记得标题中的专名或英文产品名时，可以先用它定位，再核对摘要。

## 加上时间窗口

下面查询 2026 年 10 月发布、包含指定短语的记录。在终端用 Node.js 的 `.mjs` 文件运行。`since` 包含起点，`until` 不包含终点。若文章没有发布日期，查询用抓取时间。

```js
const url = new URL("http://127.0.0.1:18473/api/items")
url.search = new URLSearchParams({
  q: '"vector search"',
  since: "2026-10-01T00:00:00Z",
  until: "2026-11-01T00:00:00Z",
  limit: "20"
})
const response = await fetch(url)
if (!response.ok) throw new Error("HTTP " + response.status)
const { total, items } = await response.json()
console.log(total)
console.table(items.map(({ title, pub_date }) => ({ title, pub_date })))
```

`author` 支持部分名称，至少两个字符。第一次查不到时去掉作者限制，看看记录实际使用了笔名、机构名还是空值。需要不断重复同一检索时，把验证过的关键词放进[专题订阅](/zh-CN/blog/merge-filter-rss-feeds)。
